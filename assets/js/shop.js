import { supabase } from './lib/supabase.js';
import { debounce } from './lib/utils.js';
import { createProductCard } from './lib/components.js';

let currentPage = 0;
const pageSize = 12;
let hasMore = true;

const searchInput = document.getElementById('search-input');
const categoryFilter = document.getElementById('category-filter');
const priceMin = document.getElementById('price-min');
const priceMax = document.getElementById('price-max');
const sortFilter = document.getElementById('sort-filter');
const productsGrid = document.getElementById('products-grid');
const loadMoreBtn = document.getElementById('load-more-btn');

async function loadCategories() {
    const { data } = await supabase.from('categories').select('*');
    if (data) {
        data.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = c.name;
            categoryFilter.appendChild(opt);
        });
        
        // Check URL for category
        const params = new URLSearchParams(window.location.search);
        const catSlug = params.get('category');
        if (catSlug) {
            const cat = data.find(c => c.slug === catSlug);
            if (cat) categoryFilter.value = cat.id;
        }
    }
}

async function loadProducts(reset = false) {
    if (reset) {
        currentPage = 0;
        productsGrid.innerHTML = '';
        hasMore = true;
        loadMoreBtn.style.display = 'none';
    }
    if (!hasMore) return;

    let query = supabase.from('products_view').select('*');

    // Filters
    const params = new URLSearchParams(window.location.search);
    let search = searchInput.value.trim();
    if (!search && params.get('q')) {
        search = params.get('q');
        searchInput.value = search; // Sync input visually
    }

    if (search) {
        query = query.textSearch('name', search, { type: 'websearch' });
        supabase.rpc('increment_search_term', { search_query: search }).then();
    }
    
    if (categoryFilter.value) query = query.eq('category_id', categoryFilter.value);
    if (priceMin.value) query = query.gte('min_price', priceMin.value);
    if (priceMax.value) query = query.lte('max_price', priceMax.value);

    // Sorting
    switch(sortFilter.value) {
        case 'price_asc': query = query.order('min_price', { ascending: true }); break;
        case 'price_desc': query = query.order('min_price', { ascending: false }); break;
        default: query = query.order('id', { ascending: false }); // Using ID as proxy for newest in view
    }

    query = query.range(currentPage * pageSize, (currentPage + 1) * pageSize - 1);

    const { data, error } = await query;
    
    if (error) {
        console.error(error);
        return;
    }

    if (data.length < pageSize) {
        hasMore = false;
        loadMoreBtn.style.display = 'none';
    } else {
        loadMoreBtn.style.display = 'inline-flex';
    }

    if (data.length === 0 && reset) {
        productsGrid.innerHTML = '<p style="grid-column: 1/-1;">No products found.</p>';
        return;
    }

    const html = data.map(p => createProductCard(p)).join('');
    if (reset) {
        productsGrid.innerHTML = html;
    } else {
        productsGrid.innerHTML += html;
    }
    
    currentPage++;
}

// Event Listeners
const reloadDebounced = debounce(() => loadProducts(true), 500);

searchInput.addEventListener('input', reloadDebounced);
categoryFilter.addEventListener('change', () => loadProducts(true));
priceMin.addEventListener('input', reloadDebounced);
priceMax.addEventListener('input', reloadDebounced);
sortFilter.addEventListener('change', () => loadProducts(true));

loadMoreBtn.addEventListener('click', () => loadProducts(false));

document.addEventListener('DOMContentLoaded', () => {
    loadCategories();
    loadProducts(true);
});
