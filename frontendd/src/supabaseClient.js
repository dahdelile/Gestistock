

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://gzykghdboefrloeerfxb.supabase.co'.trim();
const supabaseAnonKey = 'sb_publishable_0c7XL63RwnMnndfhJLg6bg_xCUYla0n'.trim();

if (!/^https?:\/\/.+/.test(supabaseUrl)) {
  throw new Error(`URL Supabase invalide : ${supabaseUrl}`);
}

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: window.localStorage
    }
  }
);




