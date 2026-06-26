import { supabase, userProfile } from './lib/supabase.js';
import { showToast } from './lib/utils.js';

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('profile-form');
    if (!form || !userProfile) return;

    document.getElementById('prof-name').value = userProfile.full_name || '';

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = form.querySelector('button');
        btn.disabled = true;
        btn.textContent = 'Saving...';

        const name = document.getElementById('prof-name').value;
        const { error } = await supabase.from('profiles')
            .update({ full_name: name })
            .eq('id', userProfile.id);

        if (error) {
            showToast(error.message, 'danger');
        } else {
            showToast('Profile updated!', 'success');
        }
        
        btn.disabled = false;
        btn.textContent = 'Save Changes';
    });
});
