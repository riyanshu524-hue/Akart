import { supabase, currentUser } from './lib/supabase.js';
import { showToast, getCartGuestId } from './lib/utils.js';

const urlParams = new URLSearchParams(window.location.search);
const productId = urlParams.get('id');

async function loadProduct() {
    if (!productId) {
        document.getElementById('product-container').innerHTML = '<p>Product not found.</p>';
        return;
    }

    const { data: product, error } = await supabase.from('products_view').select('*').eq('id', productId).single();
    if (error || !product) {
        document.getElementById('product-container').innerHTML = '<p>Product not found.</p>';
        return;
    }
    
    // Log view
    supabase.rpc('record_product_view', { p_id: productId }).then();

    document.getElementById('breadcrumb-title').textContent = product.name;

    // Load Vendors for Buy Box
    const { data: vendors } = await supabase.from('vendor_products')
        .select('*, vendors(name, slug)')
        .eq('product_id', productId)
        .eq('status', 'active')
        .order('price', { ascending: true }); // Lowest price first
        
    const bestOffer = (vendors && vendors.length > 0) ? vendors[0] : null;

    // Render Product Details
    const container = document.getElementById('product-container');
    const images = product.images.length ? product.images : [{url: 'https://via.placeholder.com/600'}];
    
    const priceParts = bestOffer ? bestOffer.price.toString().split('.') : product.min_price.toString().split('.');
    const whole = new Intl.NumberFormat('en-IN').format(priceParts[0]);
    const fraction = priceParts.length > 1 ? priceParts[1] : '00';

    const renderBuyBox = () => {
        if (!bestOffer) {
            return `
                <div class="buy-box">
                    <h3 style="color: var(--price-color);">Currently unavailable.</h3>
                    <p class="text-secondary mt-2">We don't know when or if this item will be back in stock.</p>
                </div>
            `;
        }
        
        return `
            <div class="buy-box">
                <div class="buy-box-price">
                    <span style="font-size: 0.8rem; vertical-align: top;">₹</span>\${whole}<span style="font-size: 0.8rem; vertical-align: top;">\${fraction}</span>
                </div>
                
                <div class="delivery-msg">
                    <span style="color:var(--link-color)">FREE Delivery</span> <strong>Tomorrow</strong>. Order within 5 hrs 30 mins.
                </div>
                
                <div class="in-stock">
                    \${bestOffer.stock > 0 ? 'In stock' : '<span style="color:#B12704">Out of stock</span>'}
                </div>
                
                <div class="form-group mt-2">
                    <label>Quantity:</label>
                    <select id="buybox-qty" class="form-control" style="width: auto; display: inline-block;">
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                        <option value="4">4</option>
                    </select>
                </div>
                
                <div class="mt-4" style="display:flex; flex-direction:column; gap:0.5rem;">
                    <button id="add-to-cart-primary" class="btn btn-primary" style="width:100%; border-radius: 100px; padding: 0.75rem;" data-vp-id="\${bestOffer.id}" \${bestOffer.stock <= 0 ? 'disabled' : ''}>Add to Cart</button>
                    <button id="buy-now-primary" class="btn btn-secondary" style="width:100%; border-radius: 100px; padding: 0.75rem;" data-vp-id="\${bestOffer.id}" \${bestOffer.stock <= 0 ? 'disabled' : ''}>Buy Now</button>
                </div>
                
                <div class="sold-by-grid">
                    <span>Payment</span>
                    <span style="color:var(--link-color)">Secure transaction</span>
                    
                    <span>Ships from</span>
                    <span>AmazonClone</span>
                    
                    <span>Sold by</span>
                    <span><a href="/store/\${bestOffer.vendors.slug}">\${bestOffer.vendors.name}</a></span>
                </div>
                
                <hr style="margin: 1rem 0; border: 0; border-top: 1px solid var(--border-color);">
                
                <button id="add-wishlist" class="btn btn-outline" style="width: 100%;">Add to Wish List</button>
            </div>
        `;
    };

    container.innerHTML = `
        <div class="gallery-thumbs">
            \${images.map((img, i) => `<img src="\${img.url}" class="gallery-thumb \${i===0?'active':''}" data-src="\${img.url}">`).join('')}
        </div>
        <div class="image-col">
            <img src="\${images[0].url}" id="main-image" class="gallery-main" alt="\${product.name}">
        </div>
        <div class="details-col">
            <h1 style="font-size: 1.5rem; font-weight: 400; line-height: 1.3;">\${product.name}</h1>
            <a href="/shop" style="font-size: 0.875rem;">Visit the AmazonClone Store</a>
            <hr style="margin: 0.5rem 0; border: 0; border-top: 1px solid var(--border-color);">
            
            \${bestOffer ? \`
            <div style="margin-top:0.5rem;">
                 <span style="font-size: 1rem; color: #B12704; vertical-align: top;">-0%</span>
                 <span style="font-size: 1.75rem; color: #0f1111;"><span style="font-size: 0.8rem; vertical-align: top;">₹</span>\${whole}</span>
                 <p style="font-size: 0.75rem; color: var(--text-secondary);">Inclusive of all taxes</p>
            </div>
            \` : ''}
            
            <h4 class="mt-4">About this item</h4>
            <ul class="feature-bullets">
                \${product.description.split('\\n').filter(l => l.trim()).map(line => `<li>\${line}</li>`).join('')}
            </ul>
        </div>
        <div class="buybox-col">
            \${renderBuyBox()}
        </div>
    `;

    // Setup Gallery
    const mainImg = document.getElementById('main-image');
    document.querySelectorAll('.gallery-thumb').forEach(thumb => {
        thumb.addEventListener('mouseover', (e) => { // Amazon uses hover for thumbs
            document.querySelectorAll('.gallery-thumb').forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');
            mainImg.src = e.target.dataset.src;
        });
    });

    // Wishlist
    document.getElementById('add-wishlist')?.addEventListener('click', async () => {
        if (!currentUser) {
            showToast('Please login to add to wishlist', 'warning');
            return;
        }
        const { error } = await supabase.from('wishlist').insert([{ user_id: currentUser.id, product_id: product.id }]);
        if (error) showToast(error.message, 'danger');
        else showToast('Added to List', 'success');
    });

    // Primary Add to cart
    document.getElementById('add-to-cart-primary')?.addEventListener('click', async (e) => {
        const vpId = e.target.dataset.vpId;
        const qty = parseInt(document.getElementById('buybox-qty').value) || 1;
        await addToCart(vpId, qty);
    });

    document.getElementById('buy-now-primary')?.addEventListener('click', async (e) => {
        const vpId = e.target.dataset.vpId;
        const qty = parseInt(document.getElementById('buybox-qty').value) || 1;
        await addToCart(vpId, qty);
        window.location.href = '/checkout';
    });

    // Render Other Vendors
    if (vendors && vendors.length > 1) {
        document.getElementById('vendors-section').style.display = 'block';
        const vendorList = document.getElementById('vendor-offers');
        
        // Skip the first one as it's in the buybox
        const otherVendors = vendors.slice(1);
        
        vendorList.innerHTML = otherVendors.map(v => {
            const p = new Intl.NumberFormat('en-IN').format(v.price);
            return `
            <div class="vendor-list-item">
                <div style="flex:1;">
                    <span style="font-size: 1.125rem; font-weight: 700; color: var(--price-color);">₹\${p}</span>
                    <p style="font-size: 0.875rem;">FREE Delivery</p>
                </div>
                <div style="flex:1;">
                    <p style="font-size: 0.875rem; color: var(--text-secondary);">Sold by: <a href="/store/\${v.vendors.slug}">\${v.vendors.name}</a></p>
                </div>
                <div style="flex: 0 0 120px; text-align: right;">
                    <button class="btn btn-outline add-to-cart-secondary" style="width: 100%; border-radius: 100px;" data-vp-id="\${v.id}">Add to Cart</button>
                </div>
            </div>
        `}).join('');
        
        document.querySelectorAll('.add-to-cart-secondary').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const vpId = e.target.dataset.vpId;
                await addToCart(vpId, 1);
            });
        });
    }
}

async function addToCart(vendorProductId, quantity = 1) {
    const payload = {
        vendor_product_id: vendorProductId,
        quantity: quantity
    };
    if (currentUser) {
        payload.user_id = currentUser.id;
    } else {
        payload.session_id = getCartGuestId();
    }
    
    // Check if exists
    const { data: existing } = await supabase.from('cart_items')
        .select('*')
        .eq('vendor_product_id', vendorProductId)
        .eq(currentUser ? 'user_id' : 'session_id', currentUser ? currentUser.id : getCartGuestId())
        .single();

    let error;
    if (existing) {
        const res = await supabase.from('cart_items').update({ quantity: existing.quantity + quantity }).eq('id', existing.id);
        error = res.error;
    } else {
        const res = await supabase.from('cart_items').insert([payload]);
        error = res.error;
    }

    if (error) {
        showToast('Error adding to cart', 'danger');
    } else {
        showToast('Added to Cart', 'success');
    }
}

document.addEventListener('DOMContentLoaded', loadProduct);
