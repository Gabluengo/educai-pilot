import { requerirPerfil } from "@/lib/auth";
import { FormularioImportar } from "./FormularioImportar";

export default async function Importar() {
  await requerirPerfil("profesor");
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold">Importar ejercicios</h1>
      <p className="mt-2 text-sm text-slate-600">Sube el .json de la skill, o un .zip con el JSON y sus imágenes SVG. Se comprueba todo antes de guardar; si algo falla, no se guarda nada. Entran «en revisión» y, si ya existían, se actualizan por su ref.</p>
      <FormularioImportar />
    </main>
  );
}
