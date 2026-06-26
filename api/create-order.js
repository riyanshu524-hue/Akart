const { createClient } = require('@supabase/supabase-js');
const Razorpay = require('razorpay');

const supabase = createClient(
  process.env.PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const razorpay = new Razorpay({
  key_id: process.env.PUBLIC_RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    // 1. Authorize user (Extract token)
    const token = req.headers.authorization?.split(' ')[1];
    let userId = null;
    let sessionId = req.body.session_id;

    if (token) {
      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (error) throw new Error("Invalid token");
      userId = user.id;
    } else if (!sessionId) {
      throw new Error("Unauthenticated and no session ID provided");
    }

    // 2. Fetch cart items from DB (NEVER TRUST CLIENT TOTALS)
    let query = supabase.from('cart_items').select('*, vendor_product_id, variant_id, quantity');
    if (userId) query = query.eq('user_id', userId);
    else query = query.eq('session_id', sessionId);

    const { data: cartItems, error: cartError } = await query;
    if (cartError || !cartItems || cartItems.length === 0) throw new Error("Cart is empty");

    let total = 0;
    const orderItems = [];

    // 3. Calculate total securely
    for (const item of cartItems) {
      let price = 0;
      let vendorId = null;

      if (item.vendor_product_id) {
        const { data: vp } = await supabase.from('vendor_products').select('price, vendor_id').eq('id', item.vendor_product_id).single();
        price = vp.price;
        vendorId = vp.vendor_id;
      } else if (item.variant_id) {
        const { data: pv } = await supabase.from('product_variants').select('price').eq('id', item.variant_id).single();
        price = pv.price;
      }

      total += price * item.quantity;
      orderItems.push({
        vendor_product_id: item.vendor_product_id,
        variant_id: item.variant_id,
        quantity: item.quantity,
        price: price,
        vendor_id: vendorId
      });
    }

    // Add shipping / handle coupons (Simplified)
    // Create DB Order
    const { data: order, error: orderError } = await supabase.from('orders').insert([{
      user_id: userId,
      total: total,
      status: 'pending'
    }]).select().single();
    
    if (orderError) throw orderError;

    // Split into Vendor Orders
    const vendorMap = {};
    for (const item of orderItems) {
      if (item.vendor_id) {
        if (!vendorMap[item.vendor_id]) vendorMap[item.vendor_id] = { total: 0, items: [] };
        vendorMap[item.vendor_id].total += item.price * item.quantity;
        vendorMap[item.vendor_id].items.push(item);
      } else {
        if (!vendorMap['platform']) vendorMap['platform'] = { total: 0, items: [] };
        vendorMap['platform'].total += item.price * item.quantity;
        vendorMap['platform'].items.push(item);
      }
    }

    for (const [vId, vData] of Object.entries(vendorMap)) {
      const vOrderPayload = {
        order_id: order.id,
        total: vData.total,
        status: 'pending'
      };
      if (vId !== 'platform') vOrderPayload.vendor_id = vId;

      const { data: vOrder } = await supabase.from('vendor_orders').insert([vOrderPayload]).select().single();
      
      const vOrderItems = vData.items.map(i => ({
        order_id: order.id,
        vendor_order_id: vOrder.id,
        vendor_product_id: i.vendor_product_id,
        variant_id: i.variant_id,
        price: i.price,
        quantity: i.quantity
      }));
      await supabase.from('order_items').insert(vOrderItems);
    }

    // 4. Create Razorpay Order
    const rzpOrder = await razorpay.orders.create({
      amount: Math.round(total * 100), // convert to paise
      currency: "INR",
      receipt: order.id,
      notes: { order_id: order.id }
    });

    // 5. Save payment intent
    await supabase.from('payments').insert([{
      order_id: order.id,
      razorpay_order_id: rzpOrder.id,
      amount: total,
      status: 'pending'
    }]);

    // Clear cart
    if (userId) await supabase.from('cart_items').delete().eq('user_id', userId);
    else await supabase.from('cart_items').delete().eq('session_id', sessionId);

    res.json({ rzp_order_id: rzpOrder.id, order_id: order.id, amount: rzpOrder.amount });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};
