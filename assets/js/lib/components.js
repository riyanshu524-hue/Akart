import { currentUser, supabase } from './supabase.js';
import { formatCurrency } from './utils.js';

export function renderNavbar() {
  const header = document.createElement('header');
  header.className = 'navbar';
  
  const userName = currentUser?.user_metadata?.full_name || 'Sign in';
  
  header.innerHTML = `
    <div class="navbar-top">
      <a href="/" class="brand">
        <img id="brand-logo" src="" alt="Logo" style="display:none; max-height: 40px;" />
        <span id="brand-name">AmazonClone</span>
      </a>
      
      <div class="nav-search-bar">
        <select style="background: #f3f3f3; border: none; padding: 0 10px; border-right: 1px solid #ccc; color: #333; font-size: 0.75rem;">
            <option>All</option>
        </select>
        <input type="text" class="nav-search-input" id="global-search" placeholder="Search products...">
        <button class="nav-search-btn" id="global-search-btn">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
        </button>
      </div>

      <div class="nav-tools">
        <a href="/profile" class="nav-tool-item">
            <span class="nav-tool-line-1">Hello, \${userName}</span>
            <span class="nav-tool-line-2">Account & Lists</span>
        </a>
        <a href="/orders" class="nav-tool-item">
            <span class="nav-tool-line-1">Returns</span>
            <span class="nav-tool-line-2">& Orders</span>
        </a>
        <a href="/cart" class="nav-tool-item" style="flex-direction: row; align-items: center; gap: 5px;">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
            <span class="nav-tool-line-2" style="color: var(--accent);">Cart</span>
        </a>
      </div>
    </div>
    
    <div class="navbar-bottom">
        <a href="/shop">All</a>
        <a href="/shop?category=electronics">Electronics</a>
        <a href="/shop?category=clothing">Fashion</a>
        <a href="/shop?category=home-kitchen">Home & Kitchen</a>
        <a href="/vendor/index.html">Sell on Platform</a>
        \${currentUser ? \`<a href="#" id="logout-btn">Logout</a>\` : \`<a href="/login">Login</a>\`}
    </div>
  `;
  document.body.prepend(header);

  // Global search redirect
  document.getElementById('global-search-btn')?.addEventListener('click', () => {
      const q = document.getElementById('global-search').value;
      if (q) window.location.href = \`/shop?q=\${encodeURIComponent(q)}\`;
  });

  document.getElementById('global-search')?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
          const q = e.target.value;
          if (q) window.location.href = \`/shop?q=\${encodeURIComponent(q)}\`;
      }
  });

  document.getElementById('logout-btn')?.addEventListener('click', async (e) => {
    e.preventDefault();
    await supabase.auth.signOut();
    window.location.reload();
  });
}

export function renderFooter() {
  const footer = document.createElement('footer');
  footer.style.background = 'var(--primary-light)';
  footer.style.color = 'white';
  footer.style.padding = '3rem 0 1rem';
  footer.style.marginTop = '2rem';
  
  footer.innerHTML = `
    <div class="container text-center">
      <div style="display: flex; justify-content: center; gap: 2rem; margin-bottom: 2rem; font-size: 0.875rem;">
        <a href="/setup.html" style="color: white; text-decoration: none;">Setup Wizard</a>
        <a href="/admin/index.html" style="color: white; text-decoration: none;">Admin Dashboard</a>
        <a href="/vendor/index.html" style="color: white; text-decoration: none;">Seller Dashboard</a>
      </div>
      <p id="footer-copy" style="color: #ccc; font-size: 0.75rem;">&copy; \${new Date().getFullYear()} <span id="footer-brand">AmazonClone</span>. All rights reserved.</p>
    </div>
  `;
  document.body.appendChild(footer);
  
  const settings = JSON.parse(localStorage.getItem('store_settings') || '{}');
  const footerBrand = document.getElementById('footer-brand');
  if(footerBrand && settings.site_name) footerBrand.textContent = settings.site_name;
}

export function createProductCard(product) {
  // Use product.min_price for display
  const priceParts = product.min_price.toString().split('.');
  const whole = priceParts[0];
  const fraction = priceParts.length > 1 ? priceParts[1] : '00';
  
  // Format to standard Indian Rupee format manually for custom HTML
  const formattedWhole = new Intl.NumberFormat('en-IN').format(whole);

  // In a true multi-vendor system, we'd fetch the lowest price vendor name, 
  // but for the catalog view, we assume multiple sellers.
  const vendorLabel = product.total_stock > 0 ? 'Multiple Sellers available' : 'Out of Stock';
    
  return \`
    <a href="/product?id=\${product.id}" class="product-card" style="text-decoration: none;">
      <div class="product-card-img-wrap">
          <img src="\${product.images[0]?.url || 'https://via.placeholder.com/200'}" class="product-card-img" alt="\${product.name}">
      </div>
      <h3 class="product-title">\${product.name}</h3>
      <div class="product-vendor">sold by <span style="color: var(--link-color);">Various Vendors</span></div>
      
      <div class="mt-2">
          <span class="product-price-symbol">₹</span>
          <span class="product-price">\${formattedWhole}</span>
          <span class="product-price-symbol" style="top: -0.5rem;">\${fraction}</span>
      </div>
      
      <div style="color: #007600; font-size: 0.75rem; margin-top: 0.25rem;">In stock</div>
    </a>
  \`;
}
