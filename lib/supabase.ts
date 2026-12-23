import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

let client: SupabaseClient | null = null;

// Um único cliente por navegador: evita várias instâncias de autenticação
// disputando a mesma chave de armazenamento.
export function getSupabase() {
  if (!url || !key) {
    throw new Error("Configure as variáveis do Supabase no arquivo .env.local.");
  }
  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  }
  return client;
}
