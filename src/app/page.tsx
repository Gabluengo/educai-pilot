import Link from "next/link";

export default function Portada() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-3xl font-bold">Química de 2º de Bachillerato</h1>
      <p className="mt-4 text-slate-600">
        Banco de ejercicios revisados por tu profesor, con pistas y soluciones paso a paso, para preparar la PAU.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/login" className="rounded bg-slate-900 px-4 py-2 text-white">Entrar</Link>
        <a href={`mailto:${process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? ""}`} className="rounded border px-4 py-2">
          Contacto
        </a>
      </div>
      <p className="mt-10 text-sm text-slate-500">El acceso es solo por invitación del profesor.</p>
    </main>
  );
}
