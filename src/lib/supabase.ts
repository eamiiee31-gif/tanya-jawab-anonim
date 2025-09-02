import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Variabel lingkungan Supabase tidak ditemukan. Pastikan Anda telah membuat file .env di direktori utama proyek dengan isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY, lalu restart server."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)