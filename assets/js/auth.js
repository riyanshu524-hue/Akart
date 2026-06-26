import { supabase } from './lib/supabase.js';
import { showToast } from './lib/utils.js';

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = loginForm.querySelector('button');
            btn.disabled = true;
            btn.textContent = 'Logging in...';

            const { error } = await supabase.auth.signInWithPassword({
                email: document.getElementById('email').value,
                password: document.getElementById('password').value
            });

            if (error) {
                showToast(error.message, 'danger');
                btn.disabled = false;
                btn.textContent = 'Login';
            } else {
                window.location.href = '/';
            }
        });
    }

    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = registerForm.querySelector('button');
            btn.disabled = true;
            btn.textContent = 'Registering...';

            const { error } = await supabase.auth.signUp({
                email: document.getElementById('email').value,
                password: document.getElementById('password').value,
                options: {
                    data: {
                        full_name: document.getElementById('name').value
                    }
                }
            });

            if (error) {
                showToast(error.message, 'danger');
                btn.disabled = false;
                btn.textContent = 'Register';
            } else {
                showToast('Registration successful! Please check your email.', 'success');
                setTimeout(() => window.location.href = '/login', 2000);
            }
        });
    }
});
