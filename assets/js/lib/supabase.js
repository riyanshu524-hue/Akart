import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.0/+esm';
import { ENV } from '../env.js';

if (!ENV.SUPABASE_URL || !ENV.SUPABASE_ANON_KEY) {
  console.error("Missing Supabase configuration. Please run setup wizard.");
}

export const supabase = createClient(
  ENV.SUPABASE_URL || 'https://placeholder.supabase.co', 
  ENV.SUPABASE_ANON_KEY || 'placeholder'
);

// Global auth state
export let currentUser = null;
export let userProfile = null;

export async function initAuth() {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    currentUser = session.user;
    const { data } = await supabase.from('profiles').select('*').eq('id', currentUser.id).single();
    userProfile = data;
  }

  supabase.auth.onAuthStateChange(async (event, session) => {
    if (session) {
      currentUser = session.user;
      const { data } = await supabase.from('profiles').select('*').eq('id', currentUser.id).single();
      userProfile = data;
    } else {
      currentUser = null;
      userProfile = null;
    }
  });
}
