import { requerirPerfil } from "@/lib/auth";
import { FormularioImportar } from "./FormularioImportar";

export default async function Importar() {
  await requerirPerfil("profesor");
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold">Importar ejercicios</h1>
      <p className="mt-2 text-sm text-slate-600">Sube el JSON que genera la skill (formato 1). Entran «en revisión»; no los ve ningún alumno hasta que los publiques.</p>
      <FormularioImportar />
    </main>
  );
}
