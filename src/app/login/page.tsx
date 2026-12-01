import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

async function entrar(formData: FormData) {
  "use server";
  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email")),
    password: String(formData.get("password")),
  });
  if (error) redirect("/login?error=1");
  const { data: { user } } = await supabase.auth.getUser();
  const { data: perfil } = await supabase.from("profiles").select("rol").eq("id", user!.id).single();
  if (perfil?.rol === "alumno") await supabase.from("eventos").insert({ user_id: user!.id, tipo: "entrada" });
  redirect(perfil?.rol === "profesor" ? "/profesor" : "/alumno");
}

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold">Entrar</h1>
      <form action={entrar} className="mt-6 space-y-4">
        <input name="email" type="email" required placeholder="Correo" className="w-full rounded border p-2" />
        <input name="password" type="password" required placeholder="Contraseña" className="w-full rounded border p-2" />
        {error && <p className="text-sm text-red-600">Correo o contraseña incorrectos.</p>}
        <button className="w-full rounded bg-slate-900 p-2 text-white">Entrar</button>
      </form>
    </main>
  );
}
