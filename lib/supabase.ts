import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function getSupabase() {
  if (!url || !key) {
    throw new Error("Configure as variáveis do Supabase no arquivo .env.local.");
  }
  return createClient(url, key);
}