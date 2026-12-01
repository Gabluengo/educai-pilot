import { redirect } from "next/navigation";
import { requerirPerfil } from "@/lib/auth";

async function crearCuenta(formData: FormData) {
  "use server";
  const { supabase, perfil } = await requerirPerfil();
  if (formData.get("privacidad") !== "on") redirect("/alumno/bienvenida?error=privacidad");
  const password = String(formData.get("password"));
  if (password.length < 8) redirect("/alumno/bienvenida?error=password");
  await supabase.auth.updateUser({ password });
  await supabase.from("profiles").update({ acepta_privacidad_en: new Date().toISOString() }).eq("id", perfil.id);
  redirect("/alumno");
}

export default async function Bienvenida({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  await requerirPerfil();
  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold">Bienvenido</h1>
      <form action={crearCuenta} className="mt-6 space-y-4">
        <input name="password" type="password" minLength={8} required placeholder="Crea tu contraseña (mín. 8)" className="w-full rounded border p-2" />
        <label className="flex gap-2 text-sm">
          <input type="checkbox" name="privacidad" />
          <span>
            Acepto que se guarden mi nombre, correo y actividad en la web, en servidores de la UE. Puedo pedir que se borren
            en cualquier momento. Si soy menor de 14 años, lo aceptan mis padres.
          </span>
        </label>
        {error === "privacidad" && <p className="text-sm text-red-600">Debes aceptar el aviso de privacidad.</p>}
        {error === "password" && <p className="text-sm text-red-600">La contraseña debe tener al menos 8 caracteres.</p>}
        <button className="w-full rounded bg-slate-900 p-2 text-white">Continuar</button>
      </form>
    </main>
  );
}
