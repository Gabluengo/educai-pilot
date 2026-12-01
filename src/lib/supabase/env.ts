/**
 * Claves de Supabase. Acepta los nombres nuevos (publishable / secret) y,
 * como respaldo, los antiguos (anon / service_role).
 */
export function urlSupabase() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL!;
}

export function clavePublica() {
  return (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!;
}

export function claveSecreta() {
  const k = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!k) throw new Error("Falta SUPABASE_SECRET_KEY en las variables de entorno.");
  return k;
}
