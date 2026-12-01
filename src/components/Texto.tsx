import katex from "katex";
import "katex/contrib/mhchem";

/** Muestra texto con fórmulas entre $...$ (KaTeX + mhchem, p. ej. $\ce{2H2 + O2 -> 2H2O}$). */
export function Texto({ children, className }: { children: string; className?: string }) {
  const partes = children.split(/(\$[^$]+\$)/g);
  return (
    <span className={className}>
      {partes.map((p, i) =>
        p.startsWith("$") && p.endsWith("$") && p.length > 2 ? (
          <span
            key={i}
            dangerouslySetInnerHTML={{
              __html: katex.renderToString(p.slice(1, -1), { throwOnError: false, output: "html" }),
            }}
          />
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </span>
  );
}
