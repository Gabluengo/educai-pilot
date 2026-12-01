import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

export type Rol = "profesor" | "alumno";

/** Exige sesión (y, si se indica, un rol). Devuelve el cliente de Supabase del usuario y su perfil. */
export async function requerirPerfil(rol?: Rol) {
  const supabase = await crearClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: perfil } = await supabase.from("profiles").select("id, rol, nombre, email").eq("id", user.id).single();
  if (!perfil) redirect("/login");
  if (rol && perfil.rol !== rol) redirect(perfil.rol === "profesor" ? "/profesor" : "/alumno");
  return { supabase, perfil: perfil as { id: string; rol: Rol; nombre: string | null; email: string | null } };
}
