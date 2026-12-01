import type { ReactNode } from "react";
import katex from "katex";
import "katex/contrib/mhchem";

/**
 * Markdown mínimo con fórmulas: **negrita**, *cursiva*, `código`, ![alt](imagen), párrafos
 * y $...$ (KaTeX + mhchem, p. ej. $\ce{2H2 + O2 -> 2H2O}$). Sin HTML crudo: el texto nunca se inyecta.
 */
const INLINE = /(\$[^$]+\$|!\[[^\]]*\]\([^)\s]+\)|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
const IMAGEN = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;

export function urlImagenSegura(url: string) {
  return url.startsWith("https://") || url.startsWith("/");
}

function inline(texto: string, clave: string): ReactNode[] {
  return texto.split(INLINE).map((p, i) => {
    const k = `${clave}-${i}`;
    if (!p) return null;
    if (p.length > 2 && p.startsWith("$") && p.endsWith("$")) {
      return <span key={k} dangerouslySetInnerHTML={{ __html: katex.renderToString(p.slice(1, -1), { throwOnError: false }) }} />;
    }
    const img = IMAGEN.exec(p);
    if (img) {
      // eslint-disable-next-line @next/next/no-img-element
      return urlImagenSegura(img[2]) ? <img key={k} src={img[2]} alt={img[1]} className="my-2 max-h-72 max-w-full" /> : null;
    }
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) return <strong key={k}>{inline(p.slice(2, -2), k)}</strong>;
    if (p.startsWith("*") && p.endsWith("*") && p.length > 2) return <em key={k}>{inline(p.slice(1, -1), k)}</em>;
    if (p.startsWith("`") && p.endsWith("`") && p.length > 2) return <code key={k}>{p.slice(1, -1)}</code>;
    return <span key={k}>{p}</span>;
  });
}

export function Texto({ children, className }: { children: string; className?: string }) {
  const parrafos = children.split(/\n{2,}/);
  if (parrafos.length === 1) return <span className={className}>{inline(parrafos[0], "t")}</span>;
  return (
    <div className={className}>
      {parrafos.map((p, i) => <p key={i} className="mb-2 last:mb-0">{inline(p, `p${i}`)}</p>)}
    </div>
  );
}
