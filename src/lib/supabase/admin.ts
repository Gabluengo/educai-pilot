import { createClient } from "@supabase/supabase-js";
import { claveSecreta, urlSupabase } from "./env";

/** Cliente con la clave secreta: solo en servidor (p. ej. invitar alumnos). */
export function crearClienteAdmin() {
  return createClient(urlSupabase(), claveSecreta(), { auth: { persistSession: false, autoRefreshToken: false } });
}
