import type { StoreTemplateKey } from "@/lib/store/templates/storeTemplates";

/**
 * Imagem de pré-visualização esquemática de cada template (SVG próprio, com as
 * cores do workspace). Não usa imagens nem marcas de terceiros.
 */
export function TemplateThumbnail({
  template,
  primaryColor = "#6366f1",
  accentColor = "#f59e0b",
  className,
}: {
  template: StoreTemplateKey;
  primaryColor?: string | null | undefined;
  accentColor?: string | null | undefined;
  className?: string | undefined;
}) {
  const p = primaryColor || "#6366f1";
  const a = accentColor || "#f59e0b";
  const grey = "#e5e7eb";
  const dark = "#9ca3af";
  return (
    <svg viewBox="0 0 320 200" role="img" aria-hidden="true" className={className} preserveAspectRatio="xMidYMid slice">
      <rect width="320" height="200" fill="#ffffff" />
      {template === "furniture" ? (
        <>
          <rect width="320" height="10" fill={p} />
          <rect x="110" y="3" width="100" height="4" rx="2" fill="#ffffff" opacity="0.8" />
          <rect x="12" y="16" width="40" height="8" rx="2" fill={dark} />
          <rect x="220" y="16" width="88" height="8" rx="4" fill={grey} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={12 + i * 50} y="30" width="38" height="5" rx="2" fill={i === 1 ? "#374151" : dark} />
          ))}
          <rect x="0" y="40" width="320" height="1" fill={grey} />
          <rect x="12" y="48" width="296" height="52" rx="6" fill={p} opacity="0.85" />
          <rect x="24" y="62" width="90" height="8" rx="2" fill="#ffffff" />
          <rect x="24" y="76" width="60" height="5" rx="2" fill="#ffffff" opacity="0.7" />
          <rect x="24" y="86" width="34" height="8" rx="4" fill="#ffffff" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <rect x={12 + i * 50} y="108" width="40" height="30" rx="5" fill={grey} />
              <rect x={18 + i * 50} y="142" width="28" height="4" rx="2" fill={dark} />
            </g>
          ))}
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x={12 + i * 75} y="154" width="68" height="34" rx="5" fill={grey} />
              <rect x={12 + i * 75} y="191" width="40" height="4" rx="2" fill={a} />
            </g>
          ))}
        </>
      ) : (
        <>
          <rect x="12" y="10" width="40" height="10" rx="2" fill={dark} />
          <rect x="120" y="10" width="120" height="10" rx="5" fill={grey} />
          <rect x="12" y="28" width="296" height="62" rx="8" fill={p} opacity="0.85" />
          <rect x="26" y="44" width="110" height="10" rx="2" fill="#ffffff" />
          <rect x="26" y="60" width="70" height="6" rx="2" fill="#ffffff" opacity="0.7" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={12 + i * 75} y="98" width="68" height="18" rx="9" fill={grey} />
          ))}
          <rect x="12" y="124" width="60" height="70" rx="5" fill={grey} />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={82 + i * 76} y="124" width="70" height="50" rx="5" fill={grey} />
              <rect x={82 + i * 76} y="178" width="44" height="5" rx="2" fill={dark} />
              <rect x={82 + i * 76} y="187" width="28" height="5" rx="2" fill={a} />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
