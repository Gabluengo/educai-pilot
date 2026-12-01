import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { clavePublica, urlSupabase } from "./env";

export async function crearClienteServidor() {
  const jar = await cookies();
  return createServerClient(urlSupabase(), clavePublica(), {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (lista: { name: string; value: string; options: CookieOptions }[]) => {
        try {
          lista.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // Desde un componente de servidor no se pueden escribir cookies; el middleware ya refresca la sesión.
        }
      },
    },
  });
}
