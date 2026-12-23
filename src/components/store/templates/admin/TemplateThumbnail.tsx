import type { ProductLayout, StoreTemplateKey } from "@/lib/store/templates/storeTemplates";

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
    <svg
      viewBox="0 0 320 200"
      role="img"
      aria-hidden="true"
      className={className}
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="320" height="200" fill="#ffffff" />
      {template === "tech" ? (
        <>
          <rect width="320" height="10" fill={p} />
          <rect x="12" y="16" width="40" height="8" rx="2" fill={dark} />
          <rect x="90" y="15" width="150" height="10" rx="5" fill={grey} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect
              key={i}
              x={12 + i * 50}
              y="31"
              width="38"
              height="5"
              rx="2"
              fill={dark}
            />
          ))}
          <rect
            x="12"
            y="42"
            width="296"
            height="40"
            rx="6"
            fill={p}
            opacity="0.85"
          />
          <rect x="24" y="54" width="90" height="8" rx="2" fill="#ffffff" />
          <rect x="24" y="67" width="34" height="8" rx="4" fill="#ffffff" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <rect
              key={i}
              x={12 + i * 37.5}
              y="88"
              width="31"
              height="22"
              rx="4"
              fill={grey}
            />
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <rect
                x={12 + i * 60}
                y="118"
                width="52"
                height="40"
                rx="5"
                fill={grey}
              />
              <rect
                x={12 + i * 60}
                y="161"
                width="36"
                height="4"
                rx="2"
                fill={dark}
              />
              <rect
                x={12 + i * 60}
                y="168"
                width="24"
                height="5"
                rx="2"
                fill={a}
              />
            </g>
          ))}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect
              key={i}
              x={12 + i * 50}
              y="182"
              width="42"
              height="12"
              rx="6"
              fill="#ffffff"
              stroke={dark}
            />
          ))}
        </>
      ) : template === "deals" ? (
        <>
          <rect width="320" height="10" fill={a} />
          <rect x="12" y="16" width="40" height="8" rx="2" fill={dark} />
          <rect x="120" y="15" width="120" height="10" rx="5" fill={grey} />
          <rect x="12" y="32" width="70" height="8" rx="2" fill="#374151" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect
                x={12 + i * 75}
                y="46"
                width="68"
                height="60"
                rx="5"
                fill={grey}
              />
              <rect
                x={16 + i * 75}
                y="50"
                width="22"
                height="10"
                rx="3"
                fill={a}
              />
              <rect
                x={12 + i * 75}
                y="110"
                width="30"
                height="5"
                rx="2"
                fill={dark}
              />
              <rect
                x={46 + i * 75}
                y="110"
                width="24"
                height="5"
                rx="2"
                fill={a}
              />
            </g>
          ))}
          <rect
            x="12"
            y="124"
            width="296"
            height="36"
            rx="6"
            fill={p}
            opacity="0.85"
          />
          <rect x="24" y="136" width="90" height="8" rx="2" fill="#ffffff" />
          {[0, 1, 2, 3].map((i) => (
            <rect
              key={i}
              x={12 + i * 75}
              y="168"
              width="68"
              height="26"
              rx="5"
              fill={grey}
            />
          ))}
        </>
      ) : template === "essential" ? (
        <>
          <rect x="12" y="12" width="40" height="8" rx="2" fill={dark} />
          <rect x="250" y="12" width="58" height="8" rx="4" fill={grey} />
          <rect x="0" y="28" width="320" height="86" fill={p} opacity="0.85" />
          <rect x="110" y="56" width="100" height="10" rx="2" fill="#ffffff" />
          <rect
            x="130"
            y="72"
            width="60"
            height="5"
            rx="2"
            fill="#ffffff"
            opacity="0.7"
          />
          <rect x="140" y="84" width="40" height="10" rx="5" fill="#ffffff" />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect
                x={12 + i * 100}
                y="124"
                width="92"
                height="56"
                rx="6"
                fill={grey}
              />
              <rect
                x={12 + i * 100}
                y="184"
                width="50"
                height="5"
                rx="2"
                fill={dark}
              />
              <rect
                x={12 + i * 100}
                y="192"
                width="30"
                height="5"
                rx="2"
                fill={a}
              />
            </g>
          ))}
        </>
      ) : template === "furniture" ? (
        <>
          <rect width="320" height="10" fill={p} />
          <rect
            x="110"
            y="3"
            width="100"
            height="4"
            rx="2"
            fill="#ffffff"
            opacity="0.8"
          />
          <rect x="12" y="16" width="40" height="8" rx="2" fill={dark} />
          <rect x="220" y="16" width="88" height="8" rx="4" fill={grey} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect
              key={i}
              x={12 + i * 50}
              y="30"
              width="38"
              height="5"
              rx="2"
              fill={i === 1 ? "#374151" : dark}
            />
          ))}
          <rect x="0" y="40" width="320" height="1" fill={grey} />
          <rect
            x="12"
            y="48"
            width="296"
            height="52"
            rx="6"
            fill={p}
            opacity="0.85"
          />
          <rect x="24" y="62" width="90" height="8" rx="2" fill="#ffffff" />
          <rect
            x="24"
            y="76"
            width="60"
            height="5"
            rx="2"
            fill="#ffffff"
            opacity="0.7"
          />
          <rect x="24" y="86" width="34" height="8" rx="4" fill="#ffffff" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <rect
                x={12 + i * 50}
                y="108"
                width="40"
                height="30"
                rx="5"
                fill={grey}
              />
              <rect
                x={18 + i * 50}
                y="142"
                width="28"
                height="4"
                rx="2"
                fill={dark}
              />
            </g>
          ))}
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect
                x={12 + i * 75}
                y="154"
                width="68"
                height="34"
                rx="5"
                fill={grey}
              />
              <rect
                x={12 + i * 75}
                y="191"
                width="40"
                height="4"
                rx="2"
                fill={a}
              />
            </g>
          ))}
        </>
      ) : (
        <>
          <rect x="12" y="10" width="40" height="10" rx="2" fill={dark} />
          <rect x="120" y="10" width="120" height="10" rx="5" fill={grey} />
          <rect
            x="12"
            y="28"
            width="296"
            height="62"
            rx="8"
            fill={p}
            opacity="0.85"
          />
          <rect x="26" y="44" width="110" height="10" rx="2" fill="#ffffff" />
          <rect
            x="26"
            y="60"
            width="70"
            height="6"
            rx="2"
            fill="#ffffff"
            opacity="0.7"
          />
          {[0, 1, 2, 3].map((i) => (
            <rect
              key={i}
              x={12 + i * 75}
              y="98"
              width="68"
              height="18"
              rx="9"
              fill={grey}
            />
          ))}
          <rect x="12" y="124" width="60" height="70" rx="5" fill={grey} />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect
                x={82 + i * 76}
                y="124"
                width="70"
                height="50"
                rx="5"
                fill={grey}
              />
              <rect
                x={82 + i * 76}
                y="178"
                width="44"
                height="5"
                rx="2"
                fill={dark}
              />
              <rect
                x={82 + i * 76}
                y="187"
                width="28"
                height="5"
                rx="2"
                fill={a}
              />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

/** Miniatura esquemática da página de produto: empilhada ou em separadores. */
export function ProductLayoutThumbnail({
  layout,
  primaryColor = "#6366f1",
  className,
}: {
  layout: ProductLayout;
  primaryColor?: string | null | undefined;
  className?: string | undefined;
}) {
  const p = primaryColor || "#6366f1";
  const grey = "#e5e7eb";
  const dark = "#9ca3af";
  return (
    <svg viewBox="0 0 320 200" role="img" aria-hidden="true" className={className} preserveAspectRatio="xMidYMid slice">
      <rect width="320" height="200" fill="#ffffff" />
      {layout === "tabs" ? (
        <>
          {/* Galeria com miniaturas por baixo */}
          <rect x="12" y="12" width="120" height="78" rx="6" fill={grey} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={12 + i * 31} y="95" width="27" height="16" rx="3" fill={grey} />
          ))}
          {/* Título e pontos-chave */}
          <rect x="144" y="14" width="74" height="9" rx="2" fill="#374151" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <circle cx="147" cy={36 + i * 12} r="3" fill={p} />
              <rect x="154" y={33 + i * 12} width={56 - i * 6} height="5" rx="2" fill={dark} />
            </g>
          ))}
          {/* Caixa de compra */}
          <rect x="230" y="12" width="78" height="99" rx="6" fill="#f9fafb" stroke={grey} />
          <rect x="238" y="22" width="40" height="9" rx="2" fill={p} />
          <rect x="238" y="38" width="30" height="5" rx="2" fill={dark} />
          <rect x="238" y="88" width="62" height="14" rx="5" fill={p} />
          {/* Separadores */}
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={12 + i * 62} y="124" width="50" height="6" rx="2" fill={i === 0 ? "#374151" : dark} />
          ))}
          <rect x="12" y="134" width="296" height="1" fill={grey} />
          <rect x="12" y="133" width="50" height="2" fill={p} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x="12" y={144 + i * 12} width={280 - i * 40} height="5" rx="2" fill={grey} />
          ))}
        </>
      ) : (
        <>
          <rect x="12" y="12" width="20" height="78" rx="4" fill={grey} />
          <rect x="38" y="12" width="94" height="78" rx="6" fill={grey} />
          <rect x="144" y="14" width="74" height="9" rx="2" fill="#374151" />
          <rect x="144" y="30" width="64" height="5" rx="2" fill={dark} />
          <rect x="144" y="40" width="50" height="5" rx="2" fill={dark} />
          <rect x="230" y="12" width="78" height="99" rx="6" fill="#f9fafb" stroke={grey} />
          <rect x="238" y="22" width="40" height="9" rx="2" fill={p} />
          <rect x="238" y="88" width="62" height="14" rx="5" fill={p} />
          {/* Blocos empilhados */}
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x="12" y={102 + i * 32} width="60" height="6" rx="2" fill="#374151" />
              <rect x="12" y={112 + i * 32} width="206" height="16" rx="4" fill={grey} />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
