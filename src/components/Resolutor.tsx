"use client";
import { useState, useTransition } from "react";
import { Texto } from "@/components/Texto";
import { comprobar, type Veredicto } from "@/lib/check-answer";
import type { Apartado } from "@/lib/exercise-schema";
import * as real from "@/app/alumno/ejercicio/[id]/acciones";

// En la vista previa del profesor no se guarda nada.
const nada = { guardarIntento: async () => ({ ok: true }), registrarEvento: async () => {}, reportar: async () => ({ ok: true }), valorar: async () => {} };

export type Previo = { resultado: string; respuesta: unknown; nota: number | null; comentario_profesor: string | null };
type Props = { ejercicio: { id: string; ref: string; enunciado: string; apartados: Apartado[] }; previa?: boolean; previos?: Record<string, Previo> };

export function Resolutor({ ejercicio, previa = false, previos = {} }: Props) {
  const acc = previa ? nada : real;
  return (
    <div className="mt-2">
      <h1 className="text-xl font-bold">{ejercicio.ref}</h1>
      <p className="mt-3"><Texto>{ejercicio.enunciado}</Texto></p>
      <div className="mt-6 space-y-6">
        {ejercicio.apartados.map((a) => <ApartadoCard key={a.letra} ejercicioId={ejercicio.id} a={a} acc={acc} previo={previos[a.letra]} />)}
      </div>
      <Cierre ejercicioId={ejercicio.id} acc={acc} />
    </div>
  );
}

type Acc = typeof real | typeof nada;

function ApartadoCard({ ejercicioId, a, acc, previo }: { ejercicioId: string; a: Apartado; acc: Acc; previo?: Previo }) {
  const [entrada, setEntrada] = useState("");
  const [opcion, setOpcion] = useState<number | null>(null);
  const [veredicto, setVeredicto] = useState<Veredicto | null>(null);
  const [pistas, setPistas] = useState(0);
  const [solucion, setSolucion] = useState(false);
  const [texto, setTexto] = useState(typeof previo?.respuesta === "string" ? previo.respuesta : "");
  const [enviado, setEnviado] = useState(false);
  const [, start] = useTransition();
  const r = a.respuesta;

  const pedirPista = () => {
    if (pistas >= a.pistas.length) return;
    setPistas(pistas + 1);
    start(() => { acc.registrarEvento(ejercicioId, "pedir_pista", a.letra); });
  };
  const verSolucion = () => {
    setSolucion(true);
    start(() => { acc.registrarEvento(ejercicioId, "ver_solucion", a.letra); });
  };
  const verificar = () => {
    const v = comprobar(r, r.tipo === "opcion" ? opcion : entrada);
    setVeredicto(v);
    start(() => {
      acc.guardarIntento({
        ejercicioId, apartado: a.letra, respuesta: r.tipo === "opcion" ? opcion : entrada,
        resultado: v === "correcto" ? "correcto" : "incorrecto", pistas, vioSolucion: solucion, comoFue: null,
      });
    });
  };
  const enviar = () => {
    setEnviado(true);
    start(() => {
      acc.guardarIntento({ ejercicioId, apartado: a.letra, respuesta: texto, resultado: "pendiente", pistas, vioSolucion: solucion, comoFue: null });
    });
  };

  return (
    <section className="rounded border bg-white p-4">
      <div className="font-semibold">{a.letra}) <Texto>{a.enunciado}</Texto> <span className="text-sm font-normal text-slate-500">({a.puntos} p)</span></div>

      {r.tipo === "numerica" && (
        <div className="mt-3 flex items-center gap-2">
          <input value={entrada} onChange={(e) => setEntrada(e.target.value)} inputMode="decimal" placeholder="Tu resultado"
            className="w-40 rounded border p-2" />
          {r.unidad && <span className="text-sm"><Texto>{r.unidad}</Texto></span>}
          <button onClick={verificar} disabled={!entrada.trim()} className="rounded bg-slate-900 px-3 py-2 text-white disabled:opacity-40">Comprobar</button>
        </div>
      )}
      {r.tipo === "opcion" && (
        <div className="mt-3 space-y-2">
          {r.opciones.map((o, i) => (
            <label key={i} className="flex items-center gap-2">
              <input type="radio" checked={opcion === i} onChange={() => setOpcion(i)} /> <Texto>{o}</Texto>
            </label>
          ))}
          <button onClick={verificar} disabled={opcion === null} className="rounded bg-slate-900 px-3 py-2 text-white disabled:opacity-40">Comprobar</button>
        </div>
      )}
      {r.tipo === "abierta" && (
        <div className="mt-3 space-y-2">
          {previo?.resultado === "corregido" && !enviado && (
            <p className="rounded bg-emerald-50 p-2 text-sm">
              Corregido: <strong>{previo.nota ?? "–"} / {a.puntos}</strong>
              {previo.comentario_profesor && <> · <Texto>{previo.comentario_profesor}</Texto></>}
            </p>
          )}
          {previo?.resultado === "pendiente" && !enviado && <p className="text-sm text-slate-600">Ya la enviaste; tu profesor la corregirá. Puedes mejorarla y enviarla de nuevo.</p>}
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={4} maxLength={5000}
            placeholder="Escribe aquí tu justificación" className="w-full rounded border p-2" />
          <div className="flex items-center gap-3">
            <button onClick={enviar} disabled={!texto.trim() || enviado} className="rounded bg-slate-900 px-3 py-2 text-white disabled:opacity-40">
              {previo ? "Enviar de nuevo" : "Enviar al profesor"}
            </button>
            {enviado && <span className="text-sm text-emerald-700">Enviada. Tu profesor la corregirá y verás aquí la nota.</span>}
          </div>
        </div>
      )}
      {veredicto === "correcto" && <p className="mt-2 text-emerald-700">✓ Correcto</p>}
      {veredicto === "incorrecto" && <p className="mt-2 text-red-700">✗ No coincide. Prueba con una pista o revisa el planteamiento.</p>}

      <div className="mt-3 space-y-2 text-sm">
        {a.pistas.slice(0, pistas).map((p, i) => <p key={i} className="rounded bg-amber-50 p-2">Pista {i + 1}: <Texto>{p}</Texto></p>)}
        <div className="flex gap-3">
          {pistas < a.pistas.length && <button onClick={pedirPista} className="underline">Pedir pista ({pistas}/{a.pistas.length})</button>}
          {!solucion && <button onClick={verSolucion} className="underline">Ver solución</button>}
        </div>
        {solucion && <p className="rounded bg-slate-100 p-2"><Texto>{a.solucion}</Texto></p>}
      </div>
    </section>
  );
}

function Cierre({ ejercicioId, acc }: { ejercicioId: string; acc: Acc }) {
  const [comentario, setComentario] = useState("");
  const [msg, setMsg] = useState("");
  const [, start] = useTransition();
  return (
    <section className="mt-8 rounded border bg-white p-4 text-sm">
      <h2 className="font-semibold">¿Qué te ha parecido este ejercicio?</h2>
      <textarea value={comentario} onChange={(e) => setComentario(e.target.value)} placeholder="Comentario, duda o error (opcional)"
        className="mt-2 w-full rounded border p-2" rows={2} />
      <div className="mt-2 flex flex-wrap gap-2">
        <button onClick={() => start(async () => { await acc.valorar(ejercicioId, 1, comentario); setMsg("Gracias."); })} className="rounded border px-3 py-1">👍</button>
        <button onClick={() => start(async () => { await acc.valorar(ejercicioId, -1, comentario); setMsg("Gracias."); })} className="rounded border px-3 py-1">👎</button>
        <button onClick={() => start(async () => { const r = await acc.reportar(ejercicioId, "error", comentario); setMsg(r.ok ? "Error reportado. El ejercicio se retira hasta que tu profesor lo revise." : "Escribe qué error has visto."); })} className="rounded border px-3 py-1">Reportar error</button>
        <button onClick={() => start(async () => { const r = await acc.reportar(ejercicioId, "duda", comentario); setMsg(r.ok ? "Duda enviada." : "Escribe tu duda."); })} className="rounded border px-3 py-1">Enviar duda</button>
      </div>
      {msg && <p className="mt-2 text-emerald-700">{msg}</p>}
    </section>
  );
}
