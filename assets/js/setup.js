import { supabase } from './lib/supabase.js';
import { showToast } from './lib/utils.js';

let currentStep = 1;
const totalSteps = 2;

document.addEventListener('DOMContentLoaded', async () => {
    // Check if already setup
    const { data } = await supabase.from('store_settings').select('id').single();
    if (data) {
        window.location.href = '/';
        return;
    }

    const nextBtn = document.getElementById('next-btn');
    const prevBtn = document.getElementById('prev-btn');
    const submitBtn = document.getElementById('submit-btn');
    const form = document.getElementById('setup-form');

    nextBtn.addEventListener('click', () => {
        if (!validateStep(currentStep)) return;
        document.getElementById(`step-\${currentStep}`).classList.remove('active');
        currentStep++;
        document.getElementById(`step-\${currentStep}`).classList.add('active');
        updateButtons();
    });

    prevBtn.addEventListener('click', () => {
        document.getElementById(`step-\${currentStep}`).classList.remove('active');
        currentStep--;
        document.getElementById(`step-\${currentStep}`).classList.add('active');
        updateButtons();
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!validateStep(currentStep)) return;
        
        submitBtn.disabled = true;
        submitBtn.textContent = 'Setting up...';
        
        try {
            // 1. Create Admin User
            const { data: authData, error: authErr } = await supabase.auth.signUp({
                email: document.getElementById('admin-email').value,
                password: document.getElementById('admin-password').value,
                options: {
                    data: { full_name: document.getElementById('admin-name').value }
                }
            });

            if (authErr) throw authErr;

            // 2. Insert Store Settings
            const { error: settingsErr } = await supabase.from('store_settings').insert([{
                site_name: document.getElementById('store-name').value,
                primary_color: document.getElementById('primary-color').value,
                accent_color: document.getElementById('accent-color').value,
                logo_url: document.getElementById('logo-url').value,
                marketplace_enabled: document.getElementById('marketplace-enabled').value === 'true'
            }]);

            if (settingsErr) throw settingsErr;

            showToast('Setup Complete! Redirecting...', 'success');
            setTimeout(() => {
                window.location.href = '/admin';
            }, 2000);

        } catch (error) {
            showToast(error.message || 'Setup failed', 'danger');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Complete Setup';
        }
    });

    function updateButtons() {
        prevBtn.style.display = currentStep === 1 ? 'none' : 'block';
        if (currentStep === totalSteps) {
            nextBtn.style.display = 'none';
            submitBtn.style.display = 'block';
        } else {
            nextBtn.style.display = 'block';
            submitBtn.style.display = 'none';
        }
    }

    function validateStep(step) {
        const stepEl = document.getElementById(`step-\${step}`);
        const inputs = stepEl.querySelectorAll('input[required]');
        for (let input of inputs) {
            if (!input.checkValidity()) {
                input.reportValidity();
                return false;
            }
        }
        return true;
    }
});
