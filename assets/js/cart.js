import { supabase, currentUser } from './lib/supabase.js';
import { formatCurrency, getCartGuestId, showToast } from './lib/utils.js';

async function loadCart() {
    let query = supabase.from('cart_items').select('id, quantity, vendor_product_id, vendor_products(price, product_id, products(name, images))');
    
    if (currentUser) query = query.eq('user_id', currentUser.id);
    else query = query.eq('session_id', getCartGuestId());

    const { data, error } = await query;
    const container = document.getElementById('cart-items-container');
    
    if (error) {
        container.innerHTML = '<p>Error loading cart.</p>';
        return;
    }

    if (!data || data.length === 0) {
        container.innerHTML = '<p>Your cart is empty.</p>';
        document.getElementById('cart-subtotal').textContent = '₹0';
        document.getElementById('cart-total').textContent = '₹0';
        document.getElementById('checkout-btn').style.display = 'none';
        return;
    }

    let total = 0;
    container.innerHTML = data.map(item => {
        const vp = item.vendor_products;
        if (!vp) return '';
        const prod = vp.products;
        const price = vp.price;
        const img = (prod.images && prod.images.length > 0) ? prod.images[0].url : 'https://via.placeholder.com/100';
        total += price * item.quantity;
        
        return `
            <div class="cart-item">
                <img src="\${img}" alt="\${prod.name}">
                <div class="cart-details">
                    <h4>\${prod.name}</h4>
                    <p class="product-price mt-4">\${formatCurrency(price)}</p>
                    <div style="margin-top:0.5rem; display:flex; gap:10px; align-items:center;">
                        <input type="number" class="form-control" style="width:80px;" value="\${item.quantity}" min="1" data-id="\${item.id}">
                        <button class="btn btn-outline remove-btn" data-id="\${item.id}">Remove</button>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    document.getElementById('cart-subtotal').textContent = formatCurrency(total);
    document.getElementById('cart-total').textContent = formatCurrency(total);
    document.getElementById('checkout-btn').style.display = 'block';

    // Event listeners
    document.querySelectorAll('input[type="number"]').forEach(input => {
        input.addEventListener('change', async (e) => {
            const id = e.target.dataset.id;
            const qty = parseInt(e.target.value);
            if (qty > 0) {
                await supabase.from('cart_items').update({ quantity: qty }).eq('id', id);
                loadCart();
            }
        });
    });

    document.querySelectorAll('.remove-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const id = e.target.dataset.id;
            await supabase.from('cart_items').delete().eq('id', id);
            showToast('Item removed');
            loadCart();
        });
    });
}

document.addEventListener('DOMContentLoaded', loadCart);
