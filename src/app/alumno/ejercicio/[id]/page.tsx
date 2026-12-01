import Link from "next/link";
import { notFound } from "next/navigation";
import { requerirPerfil } from "@/lib/auth";
import type { Apartado } from "@/lib/exercise-schema";
import { Resolutor } from "@/components/Resolutor";

export default async function PaginaEjercicio({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, perfil } = await requerirPerfil("alumno");
  const { data: e } = await supabase.from("ejercicios").select("id, ref, nodo_id, enunciado, apartados, dificultad").eq("id", id).single();
  if (!e) notFound();
  await supabase.from("eventos").insert({ user_id: perfil.id, tipo: "ver_ejercicio", ejercicio_id: e.id });
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href={`/alumno/tema/${e.nodo_id}`} className="text-sm underline">← Ejercicios del tema</Link>
      <Resolutor ejercicio={{ id: e.id, ref: e.ref, enunciado: e.enunciado, apartados: e.apartados as Apartado[] }} />
    </main>
  );
}
