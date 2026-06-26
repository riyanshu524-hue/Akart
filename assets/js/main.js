import { supabase } from './lib/supabase.js';
import { renderNavbar, renderFooter } from './lib/components.js';

let storeSettings = null;

export async function loadStoreSettings() {
  const cached = localStorage.getItem('store_settings');
  if (cached) {
    applySettings(JSON.parse(cached));
  }

  const { data, error } = await supabase.from('store_settings').select('*').single();
  if (error) {
    if (error.code === 'PGRST116') {
      // Table empty -> redirect to wizard
      if (!window.location.pathname.includes('setup.html')) {
        window.location.href = '/setup.html';
      }
    }
    return;
  }
  
  if (data) {
    localStorage.setItem('store_settings', JSON.stringify(data));
    storeSettings = data;
    applySettings(data);
  }
}

function applySettings(settings) {
  const root = document.documentElement;
  if (settings.primary_color) {
    root.style.setProperty('--primary', settings.primary_color);
  }
  if (settings.secondary_color) {
    root.style.setProperty('--secondary', settings.secondary_color);
  }
  if (settings.accent_color) {
    root.style.setProperty('--accent', settings.accent_color);
  }
  
  if (settings.site_name) {
    document.title = settings.site_name + (document.title ? ' | ' + document.title : '');
  }

  if (settings.favicon_url) {
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.getElementsByTagName('head')[0].appendChild(link);
    }
    link.href = settings.favicon_url;
  }
  
  // Update Navbar and Footer if they exist
  const brandName = document.getElementById('brand-name');
  if (brandName) brandName.textContent = settings.site_name;
  
  const brandLogo = document.getElementById('brand-logo');
  if (brandLogo && settings.logo_url) {
    brandLogo.src = settings.logo_url;
    brandLogo.style.display = 'block';
  } else if (brandLogo) {
    brandLogo.style.display = 'none';
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  // Try loading themes
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  
  renderNavbar();
  renderFooter();
  await loadStoreSettings();
});
