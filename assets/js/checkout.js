import { supabase, currentUser } from './lib/supabase.js';
import { ENV } from './env.js';
import { getCartGuestId, showToast } from './lib/utils.js';

document.getElementById('pay-btn').addEventListener('click', async () => {
    const form = document.getElementById('checkout-form');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const payBtn = document.getElementById('pay-btn');
    payBtn.disabled = true;
    payBtn.textContent = 'Processing...';

    try {
        const tokenResp = await supabase.auth.getSession();
        const token = tokenResp.data.session?.access_token;
        const sessionId = getCartGuestId();

        // 1. Create order on server securely
        const response = await fetch('/api/create-order', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { 'Authorization': `Bearer \${token}` } : {})
            },
            body: JSON.stringify({ session_id: sessionId })
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.error);

        // 2. Open Razorpay Checkout
        const options = {
            key: ENV.RAZORPAY_KEY_ID,
            amount: data.amount,
            currency: "INR",
            name: ENV.STORE_NAME,
            description: "Order Payment",
            order_id: data.rzp_order_id,
            handler: async function (response) {
                document.getElementById('payment-status').style.display = 'block';
                document.getElementById('payment-status').innerHTML = 'Verifying payment...';
                
                // 3. Verify Payment on Server
                const verifyRes = await fetch('/api/verify-payment', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        razorpay_payment_id: response.razorpay_payment_id,
                        razorpay_order_id: response.razorpay_order_id,
                        razorpay_signature: response.razorpay_signature,
                        order_id: data.order_id
                    })
                });
                
                if (verifyRes.ok) {
                    window.location.href = `/orders?status=success`;
                } else {
                    showToast('Payment verification failed', 'danger');
                    payBtn.disabled = false;
                    payBtn.textContent = 'Pay Now';
                }
            },
            prefill: {
                name: document.getElementById('ship-name').value,
                email: currentUser ? currentUser.email : ''
            },
            theme: {
                color: document.documentElement.style.getPropertyValue('--accent') || "#0066cc"
            }
        };

        const rzp = new Razorpay(options);
        rzp.on('payment.failed', function (response){
            showToast('Payment Failed: ' + response.error.description, 'danger');
            payBtn.disabled = false;
            payBtn.textContent = 'Pay Now';
        });
        rzp.open();

    } catch (error) {
        showToast(error.message, 'danger');
        payBtn.disabled = false;
        payBtn.textContent = 'Pay Now';
    }
});
