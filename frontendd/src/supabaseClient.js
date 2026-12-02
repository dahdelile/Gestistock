
import { createClient } from '@supabase/supabase-js';
//swdt
const supabaseUrl = 'https://dbcfhnkmuxfhllihomyt.supabase.co';
const supabaseAnonKey = 'sb_publishable_vz4cwlm243FfLJo6d8Mf5w_xSszd24a';


export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: window.localStorage
  }
  
});





