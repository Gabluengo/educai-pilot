import Link from "next/link";
import { requerirPerfil } from "@/lib/auth";
import { crearClienteAdmin } from "@/lib/supabase/admin";

async function invitar(formData: FormData) {
  "use server";
  const { supabase } = await requerirPerfil("profesor");
  const email = String(formData.get("email")).trim();
  const nombre = String(formData.get("nombre")).trim();
  const admin = crearClienteAdmin();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { nombre },
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
  });
  if (error || !data.user) return;
  const { data: asig } = await supabase.from("nodos_temario").select("id").eq("slug", "quimica-2bach-es").single();
  if (asig) await supabase.from("acceso_asignaturas").upsert({ user_id: data.user.id, asignatura_id: asig.id });
}

export default async function PanelProfesor() {
  const { supabase } = await requerirPerfil("profesor");
  const estados = ["en_revision", "publicado", "borrador", "retirado"] as const;
  const cuentas = await Promise.all(estados.map((s) => supabase.from("ejercicios").select("id", { count: "exact", head: true }).eq("estado", s)));
  const { count: porCorregir } = await supabase.from("intentos").select("id", { count: "exact", head: true }).eq("resultado", "pendiente");
  const { count: reportes } = await supabase.from("reportes").select("id", { count: "exact", head: true }).eq("estado", "abierto");
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold">Panel del profesor</h1>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {estados.map((s, i) => (
          <div key={s} className="rounded border bg-white p-3"><div className="text-2xl font-bold">{cuentas[i].count ?? 0}</div><div className="text-xs text-slate-500">{s.replace("_", " ")}</div></div>
        ))}
      </div>
      <nav className="mt-6 flex flex-wrap gap-3">
        <Link className="rounded bg-slate-900 px-4 py-2 text-white" href="/profesor/importar">Importar ejercicios</Link>
        <Link className="rounded border px-4 py-2" href="/profesor/revision">Revisar ({cuentas[0].count ?? 0})</Link>
        <Link className="rounded border px-4 py-2" href="/profesor/correcciones">Corregir respuestas ({porCorregir ?? 0})</Link>
        <Link className="rounded border px-4 py-2" href="/profesor/progreso">Progreso y reportes ({reportes ?? 0})</Link>
      </nav>
      <section className="mt-10">
        <h2 className="font-semibold">Invitar a un alumno</h2>
        <form action={invitar} className="mt-2 flex flex-wrap gap-2">
          <input name="nombre" required placeholder="Nombre" className="rounded border p-2" />
          <input name="email" type="email" required placeholder="Correo" className="rounded border p-2" />
          <button className="rounded border px-4 py-2">Enviar invitación</button>
        </form>
      </section>
    </main>
  );
}
