import { supabase, currentUser } from './lib/supabase.js';
import { formatCurrency } from './lib/utils.js';

document.addEventListener('DOMContentLoaded', async () => {
    if (!currentUser) return;

    // Fetch url param for success messages
    const params = new URLSearchParams(window.location.search);
    if (params.get('status') === 'success') {
        const msg = document.createElement('div');
        msg.className = 'section-box mb-4';
        msg.style.borderLeft = '4px solid #007600';
        msg.innerHTML = '<h3 style="color:#007600;">Payment Successful!</h3><p>Your order has been placed and is being processed.</p>';
        document.getElementById('orders-container').before(msg);
    }

    const { data: orders, error } = await supabase.from('orders')
        .select('*, order_items(*, product_variants(*), vendor_products(*, products(name, images)))')
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false });

    const container = document.getElementById('orders-container');
    
    if (error || !orders || orders.length === 0) {
        container.innerHTML = '<p>You have not placed any orders yet.</p>';
        return;
    }

    container.innerHTML = orders.map(order => {
        const date = new Date(order.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
        
        let itemsHtml = order.order_items.map(item => {
            const vp = item.vendor_products;
            if (!vp) return '';
            const prod = vp.products;
            const img = (prod.images && prod.images.length > 0) ? prod.images[0].url : 'https://via.placeholder.com/100';
            
            return `
                <div style="display:flex; gap: 1rem; margin-top: 1rem;">
                    <img src="\${img}" style="width: 80px; height: 80px; object-fit: contain;">
                    <div>
                        <a href="/product?id=\${vp.product_id}" style="font-weight: 700;">\${prod.name}</a>
                        <p class="text-secondary" style="font-size: 0.875rem;">Qty: \${item.quantity}</p>
                        <p style="font-size: 0.875rem; color: var(--price-color);">\${formatCurrency(item.price)}</p>
                    </div>
                </div>
            `;
        }).join('');

        return `
            <div class="order-card">
                <div class="order-header">
                    <div style="display:flex; gap: 2rem;">
                        <div class="order-header-group">
                            <span>ORDER PLACED</span>
                            <span style="color: var(--text-primary);">\${date}</span>
                        </div>
                        <div class="order-header-group">
                            <span>TOTAL</span>
                            <span style="color: var(--text-primary);">\${formatCurrency(order.total)}</span>
                        </div>
                    </div>
                    <div class="order-header-group" style="text-align: right;">
                        <span>ORDER # \${order.order_number}</span>
                        <span style="color: \${order.status === 'paid' ? '#007600' : 'var(--text-primary)'}; font-weight: 700;">\${order.status.toUpperCase()}</span>
                    </div>
                </div>
                <div class="order-body">
                    <h3 style="font-size: 1.125rem;">\${order.status === 'delivered' ? 'Delivered' : 'Processing Delivery'}</h3>
                    \${itemsHtml}
                </div>
            </div>
        `;
    }).join('');
});
