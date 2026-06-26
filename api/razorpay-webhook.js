const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const supabase = createClient(
  process.env.PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// We need the raw body to verify Razorpay webhooks
export const config = {
  api: {
    bodyParser: false,
  },
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    // Collect raw body
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(chunk);
    }
    const rawBody = Buffer.concat(chunks).toString('utf8');

    const signature = req.headers['x-razorpay-signature'];
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

    const expectedSignature = crypto.createHmac('sha256', secret)
                                    .update(rawBody)
                                    .digest('hex');

    if (expectedSignature !== signature) {
      return res.status(400).json({ error: 'Invalid signature' });
    }

    const event = JSON.parse(rawBody);
    
    if (event.event === 'payment.captured' || event.event === 'payment.authorized') {
      const paymentData = event.payload.payment.entity;
      const orderId = paymentData.notes.order_id;
      
      if (orderId) {
        // Find Razorpay Order ID from payment
        const rzpOrderId = paymentData.order_id;
        
        await supabase.from('payments')
          .update({ status: 'captured', razorpay_payment_id: paymentData.id })
          .eq('razorpay_order_id', rzpOrderId);
          
        await supabase.from('orders')
          .update({ status: 'paid' })
          .eq('id', orderId);
          
        const { data: vOrders } = await supabase.from('vendor_orders').select('id, vendor_id, total').eq('order_id', orderId);
        if (vOrders) {
            for (const vo of vOrders) {
              await supabase.from('vendor_orders').update({ status: 'processing' }).eq('id', vo.id);
              if (vo.vendor_id) {
                  await supabase.rpc('add_vendor_pending_balance', { v_id: vo.vendor_id, amt: vo.total });
              }
            }
        }
      }
    } else if (event.event === 'payment.failed') {
      const paymentData = event.payload.payment.entity;
      await supabase.from('payments')
        .update({ status: 'failed' })
        .eq('razorpay_order_id', paymentData.order_id);
    }

    res.json({ status: 'ok' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};
