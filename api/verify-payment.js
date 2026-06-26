const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const supabase = createClient(
  process.env.PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, order_id } = req.body;

    // 1. Verify Signature securely
    const secret = process.env.RAZORPAY_KEY_SECRET;
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto.createHmac('sha256', secret)
                                    .update(body.toString())
                                    .digest('hex');

    // Timing-safe comparison
    if (expectedSignature.length !== razorpay_signature.length || 
        !crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(razorpay_signature))) {
        throw new Error("Invalid signature");
    }

    // 2. Mark Payment Captured using Service Role
    await supabase.from('payments')
      .update({ status: 'captured', razorpay_payment_id })
      .eq('razorpay_order_id', razorpay_order_id);

    // 3. Update Order Status
    await supabase.from('orders')
      .update({ status: 'paid' })
      .eq('id', order_id);

    // 4. Update Vendor Orders & Reduce Stock
    const { data: vOrders } = await supabase.from('vendor_orders').select('id, vendor_id, total').eq('order_id', order_id);
    for (const vo of vOrders) {
      await supabase.from('vendor_orders').update({ status: 'processing' }).eq('id', vo.id);
      
      // Update vendor wallet (pending balance)
      if (vo.vendor_id) {
          // In a real prod environment, calculate commission and deduct it here.
          // For simplicity, adding full total to pending.
          await supabase.rpc('add_vendor_pending_balance', { v_id: vo.vendor_id, amt: vo.total });
      }
      
      // Reduce Stock
      const { data: items } = await supabase.from('order_items').select('vendor_product_id, quantity').eq('vendor_order_id', vo.id);
      for (const item of items) {
          if (item.vendor_product_id) {
              await supabase.rpc('decrement_stock', { vp_id: item.vendor_product_id, qty: item.quantity });
          }
      }
    }

    res.json({ success: true });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};
