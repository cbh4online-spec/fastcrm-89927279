/**
 * Filtros por característica no catálogo público (Cor, Resolução, Lente, PoE…).
 *
 * Lê só `products.specifications` (coluna pública): chaves de topo escritas pela
 * ficha/IA («Cor», «Resolução»…) e o JSON `specs` dos feeds de fornecedor
 * (ex.: Visiotech: «resolucion-maxima», «proteccion-ip»…). Nada é inventado:
 * um filtro só aparece quando vários produtos da categoria partilham poucos
 * valores, por isso categorias com dados soltos simplesmente não mostram filtros.
 *
 * Dentro de uma característica os valores somam (OU); entre características
 * restringem (E).
 *
 * Características numéricas (Lente, Resolução, Alcance…) podem aparecer como barra de
 * intervalo, como o preço, em vez de caixas de seleção. Cada loja escolhe o tipo por
 * característica em `store_settings.product_page_config.attribute_filter_modes`
 * (ver `parseAttributeFilterModes`); sem escolha, vale o `defaultMode` daqui.
 */

import { brandKey } from "./brandFacets";

export interface AttributeDef {
  id: string;
  label: string;
  /** Fontes por ordem: «specs:chave» = JSON specs do fornecedor; restantes = chave de topo. */
  sources: string[];
  /**
   * Converte texto livre num valor comparável (ex.: «4 Megapixel (2560x1440)» → «4 MP»).
   * null = o texto não dá um valor fiável e o produto fica sem esta característica.
   */
  normalize?: ((raw: string) => string | null) | undefined;
  /**
   * Característica com número (lido do valor normalizado: «2.8–12 mm (varifocal)», «4 MP», «30 m»),
   * que pode filtrar-se por intervalo. `step` = passo da barra; `unit` = unidade mostrada.
   */
  numeric?: { unit: string; step: number } | undefined;
  /** Tipo de filtro quando a loja não escolheu outro (por omissão «list»). */
  defaultMode?: AttributeFilterMode | undefined;
  /** Ordem das caixas quando a ordem alfabética engana (ex.: «1 TB» depois de «512 GB»). */
  sortValue?: ((label: string) => number) | undefined;
}

/**
 * Como a característica aparece na loja: `list` = caixas de seleção; `range` = barra de
 * intervalo (só características com `numeric`); `hidden` = não aparece.
 */
export type AttributeFilterMode = "list" | "range" | "hidden";
/** Escolha da loja por característica (id → tipo). Ids em falta usam o `defaultMode`. */
export type AttributeFilterModes = Partial<Record<string, AttributeFilterMode>>;

function num(n: string): string {
  const v = Number(n.replace(",", "."));
  return Number.isFinite(v) ? String(v) : n;
}

/** «4 Megapixel», «8 MP (4K)», «2 Mpx», «4K», «1080p» → «4 MP». */
export function normalizeResolution(raw: string): string | null {
  const s = raw.toLowerCase();
  const mp = s.match(/(\d+(?:[.,]\d+)?)\s*(?:mp\b|mpx|megap|mega\s*p)/);
  // Arredonda ao MP inteiro (5,14 MP e 5 MP são a mesma classe para quem compra)
  if (mp)
    return `${Math.max(1, Math.round(Number(mp[1]!.replace(",", "."))))} MP`;
  if (/\b(4k|uhd|3840\s*[x×]\s*2160)\b/.test(s)) return "8 MP";
  if (/\b(1080p|full\s*hd|1920\s*[x×]\s*1080)\b/.test(s)) return "2 MP";
  if (/\b2560\s*[x×]\s*1440\b/.test(s)) return "4 MP";
  return null;
}

/** «2.8mm», «4.0 mm», «2.8 ~ 12 mm Motorizada» → «2.8 mm», «4 mm», «2.8–12 mm (varifocal)». */
export function normalizeLens(raw: string): string | null {
  const range = raw.match(
    /(\d+(?:[.,]\d+)?)\s*(?:~|-|–|a)\s*(\d+(?:[.,]\d+)?)\s*mm/i,
  );
  if (range) return `${num(range[1]!)}–${num(range[2]!)} mm (varifocal)`;
  const one = raw.match(/(\d+(?:[.,]\d+)?)\s*mm/i);
  return one ? `${num(one[1]!)} mm` : null;
}

/** «IP67 (Impermeável)», «Ip67 / nema 4x» → «IP67»; «Apta para interior» → «Interior». */
export function normalizeIp(raw: string): string | null {
  const m = raw.toUpperCase().match(/\bIP\s?([0-9X]\d)\b/);
  if (m) return `IP${m[1]}`;
  return /interior/i.test(raw) ? "Interior" : null;
}

/** «Até 30 metros», «Infravermelhos até 15m», «50m» → «30 m». */
export function normalizeMeters(raw: string): string | null {
  const m = raw.match(/(\d+(?:[.,]\d+)?)\s*(?:m\b|metros?)/i);
  return m ? `${num(m[1]!)} m` : null;
}

/** «Grau 2», «EN50131 Grau 3» → «Grau 2». */
export function normalizeGrade(raw: string): string | null {
  const m = raw.match(/grau\s*(\d)/i) || raw.match(/^\s*(\d)\s*$/);
  return m ? `Grau ${m[1]}` : null;
}

/** «16 canais», «8 Canais», «16» → «16 canais». */
export function normalizeChannels(raw: string): string | null {
  const m = raw.match(/^\s*(\d+)\b/) || raw.match(/(\d+)\s*canais/i);
  if (!m) return null;
  const n = Number(m[1]);
  return n === 1 ? "1 canal" : `${n} canais`;
}

/** Número de portas («24 x 10/100/1000 Mbps» → «24 portas»). */
export function normalizePorts(raw: string): string | null {
  const m = raw.match(/^\s*(\d+)\s*(?:x|×|portas?)\b/i);
  return m ? `${Number(m[1])} portas` : null;
}

/** Ligação sem fios / rede: «Wi-Fi 2.4GHz / 4G LTE» → «Wi-Fi + 4G». */
export function normalizeConnectivity(raw: string): string | null {
  const s = raw.toLowerCase();
  if (/n[ãa]o disp/.test(s)) return null;
  const parts: string[] = [];
  if (/wi-?\s?fi|wlan|802\.11/.test(s)) parts.push("Wi-Fi");
  if (/\b(4g|lte|5g)\b/.test(s)) parts.push(/\b5g\b/.test(s) ? "5G" : "4G");
  if (/\bpoe\b/.test(s)) parts.push("PoE");
  if (/zigbee/.test(s)) parts.push("Zigbee");
  if (/jeweller/.test(s)) parts.push("Jeweller");
  if (!parts.length && /\b(rj45|ethernet|lan|cabo)\b/.test(s))
    parts.push("Cabo de rede");
  return parts.length ? parts.join(" + ") : null;
}

/** «Calha DIN (DIN-rail)», «Rack 19" (1U)», «Parede / Embutir» → «Calha DIN», «Rack», «Parede». */
export function normalizeMounting(raw: string): string | null {
  const s = raw.toLowerCase();
  if (/\bdin\b/.test(s)) return "Calha DIN";
  if (/rack/.test(s)) return "Rack";
  if (/encastr|embut/.test(s)) return "Encastrar";
  if (/superf|sobrepor/.test(s)) return "Superfície";
  if (/parede/.test(s)) return "Parede";
  if (/teto|tecto/.test(s)) return "Teto";
  if (/secret/.test(s)) return "Secretária";
  return null;
}

const COLOR_FIX: Record<string, string> = {
  preta: "Preto",
  branca: "Branco",
  cinza: "Cinzento",
  cinzenta: "Cinzento",
  black: "Preto",
  white: "Branco",
};

/** «Branco (RAL9003)», «Preto (BLK)», «Preta» → «Branco», «Preto». */
export function normalizeColor(raw: string): string | null {
  const base = raw
    .replace(/\s*\(.*?\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!base || base.length > 24) return null;
  return COLOR_FIX[base.toLowerCase()] || base;
}

/** «MicroSD até 512GB (não incluído)» → «MicroSD até 512 GB»; «Não dispõe» mantém-se. */
export function normalizeMicroSd(raw: string): string | null {
  if (/n[ãa]o disp/i.test(raw)) return "Sem cartão";
  const m = raw.match(/(\d+)\s*(gb|tb)/i);
  if (!m || !/sd/i.test(raw)) return null;
  let amount = Number(m[1]);
  let unit = m[2]!.toUpperCase();
  // «1024 GB» e «1 TB» são a mesma capacidade: um só valor no filtro.
  if (unit === "GB" && amount >= 1024 && amount % 1024 === 0) {
    amount = amount / 1024;
    unit = "TB";
  }
  return `MicroSD até ${amount} ${unit}`;
}

/** Número em texto pt/en: «1.200» (milhares) → 1200, «7,2» → 7.2, «0.9» → 0.9. */
function parseAmount(s: string): number {
  if (/^\d{1,3}(?:\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, ""));
  return Number(s.replace(",", "."));
}

function fmt(n: number): string {
  return String(Math.round(n * 1000) / 1000);
}

/** «Interior / Exterior», «Exterior e Interior», «Interno», «EXTERIOR» → «Interior e exterior», «Interior», «Exterior». */
export function normalizeIndoorOutdoor(raw: string): string | null {
  const s = raw.toLowerCase();
  const inside = /interio|intern|indoor/.test(s);
  const outside = /exterio|extern|outdoor/.test(s);
  if (inside && outside) return "Interior e exterior";
  if (inside) return "Interior";
  if (outside) return "Exterior";
  return null;
}

/** «256 GB», «1TB», «2 TB HDD» → «256 GB», «1 TB» (só armazenamento; mAh, módulos e utilizadores ficam de fora). */
export function normalizeStorageCapacity(raw: string): string | null {
  const m = raw.match(/(\d+(?:[.,]\d+)?)\s*(gb|tb)\b/i);
  if (!m) return null;
  return `${fmt(parseAmount(m[1]!))} ${m[2]!.toUpperCase()}`;
}

/** Ordem de capacidades de armazenamento (GB), para «1 TB» vir depois de «512 GB». */
export function storageCapacityOrder(label: string): number {
  const m = label.match(/(\d+(?:\.\d+)?)\s*(GB|TB)/i);
  if (!m) return Number.MAX_SAFE_INTEGER;
  return Number(m[1]) * (m[2]!.toUpperCase() === "TB" ? 1024 : 1);
}

/** «7.2 Ah», «1200 mAh», «12Ah» → «7.2 Ah», «1.2 Ah», «12 Ah». Intervalos («5.001mAh até…») ficam de fora. */
export function normalizeBatteryCapacity(raw: string): string | null {
  if (/(^|\s)(at[ée]|entre|menor|maior|inferior|superior)(\s|$)/i.test(raw))
    return null;
  const m = raw.match(/(\d+(?:[.,]\d+)*)\s*(m?)ah\b/i);
  if (!m) return null;
  const n = parseAmount(m[1]!) / (m[2] ? 1000 : 1);
  return Number.isFinite(n) && n > 0 ? `${fmt(n)} Ah` : null;
}

/** Capacidade de energia (estações e baterias grandes): só valores em Wh/kWh, tal como vêm. */
export function normalizeEnergyCapacity(raw: string): string | null {
  return /\d\s*k?wh\b/i.test(raw) && raw.length <= 32 ? raw : null;
}

/**
 * Potência em watts: «60 W», «3000VA / 2700W», «De 1000 a 2000W», «1,5 kW» → «60 W», «2700 W»,
 * «1000–2000 W», «1500 W». Gamas abertas («Até 20W», «Mais de 120W») e mW ficam de fora.
 */
export function normalizePower(raw: string): string | null {
  if (/^\s*(at[ée]|menos|mais|inferior|superior|acima)(\s|$)/i.test(raw))
    return null;
  const range = raw.match(
    /(\d+(?:[.,]\d+)?)\s*(k?)(w?)\s*(?:a|at[ée]|-|–)\s*(\d+(?:[.,]\d+)?)\s*(k?)w\b/i,
  );
  if (range) {
    // «1 a 2 kW»: o primeiro número herda o «k»; «500 W a 1 kW»: o W explícito fica.
    const loKilo = range[2] || (!range[3] && range[5]);
    const lo = parseAmount(range[1]!) * (loKilo ? 1000 : 1);
    const hi = parseAmount(range[4]!) * (range[5] ? 1000 : 1);
    if (lo < hi) return `${fmt(lo)}–${fmt(hi)} W`;
  }
  // «3000VA / 2700W» → o último valor em W (os VA e os mW não contam)
  const all = [...raw.matchAll(/(\d+(?:[.,]\d+)?)\s*(k?)w\b/gi)];
  const last = all[all.length - 1];
  if (!last) return null;
  const n = parseAmount(last[1]!) * (last[2] ? 1000 : 1);
  return n > 0 ? `${fmt(n)} W` : null;
}

/** Tensão em volts: «12 V DC», «DC 12V», «220/230/240 V», «200~240 Vac» → «12 V», «220–240 V». */
export function normalizeVoltage(raw: string): string | null {
  const s = raw.replace(/(\d),(\d)/g, "$1.$2");
  // Primeiro grupo de números que acaba em V: «220/230/240 V», «12V / 24V», «200~240 Vac», «10-24V»
  const group = s.match(
    /(?:\d+(?:\.\d+)?\s*v?\s*(?:\/|~|-|–|\ba\b|\bou\b)\s*)*\d+(?:\.\d+)?\s*v(?:ac|dc|cc|ca)?\b/i,
  );
  if (!group) return null;
  const values = (group[0].match(/\d+(?:\.\d+)?/g) || [])
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 1000);
  if (!values.length) return null;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  return lo === hi ? `${fmt(lo)} V` : `${fmt(lo)}–${fmt(hi)} V`;
}

/** Comprimento em metros: «305 metros», «0,5 m», «50 cm», «2 km» → «305 m», «0.5 m», «0.5 m», «2000 m». */
export function normalizeLength(raw: string): string | null {
  const m = raw.match(/(\d+(?:[.,]\d+)?)\s*(km|cm|m\b|metros?)/i);
  if (!m) return null;
  const unit = m[2]!.toLowerCase();
  const n =
    parseAmount(m[1]!) * (unit === "km" ? 1000 : unit === "cm" ? 0.01 : 1);
  return n > 0 ? `${fmt(n)} m` : null;
}

/** Alcance com intervalo: «6 a 15 metros», «3 m a 12 m», «Até 12 metros» → «6–15 m», «3–12 m», «12 m». */
export function normalizeMetersRange(raw: string): string | null {
  const r = raw.match(
    /(\d+(?:[.,]\d+)?)\s*(?:m|metros?)?\s*(?:a|-|–|~)\s*(\d+(?:[.,]\d+)?)\s*(?:m\b|metros?)/i,
  );
  if (r) return `${num(r[1]!)}–${num(r[2]!)} m`;
  return normalizeMeters(raw);
}

/** Tamanho do ecrã: «7"», «65 polegadas», «10.1" IPS» → «7 polegadas», «65 polegadas», «10.1 polegadas». */
export function normalizeScreenSize(raw: string): string | null {
  const m = raw.match(/(\d+(?:[.,]\d+)?)\s*(?:"|''|”|″|polegadas|pol\b|inch)/i);
  if (!m) return null;
  const n = parseAmount(m[1]!);
  return n > 0 && n < 120 ? `${fmt(n)} polegadas` : null;
}

/** Número de cartões/utilizadores: «3.000 (MF 13.56 MHz)», «Até 1.000 cartões» → «3000 cartões». */
export function normalizeCardCount(raw: string): string | null {
  const m = raw.match(/(\d{1,3}(?:\.\d{3})+|\d+)/);
  if (!m) return null;
  const n = parseAmount(m[1]!);
  return n >= 10 ? `${n} cartões` : null;
}

/** Velocidade de rede: «10/100/1000 Mbps», «Gigabit», «1.25 Gbps», «Até 10 Gbps» → «1 Gbps», «10 Gbps». Wi-Fi fica de fora. */
export function normalizeNetworkSpeed(raw: string): string | null {
  const s = raw.toLowerCase().replace(/,/g, ".");
  let best = 0;
  for (const m of s.matchAll(/(\d+(?:\.\d+)?)\s*(g|m)b(?:ps|\/s|it)?\b/g)) {
    const v = Number(m[1]) * (m[2] === "g" ? 1000 : 1);
    if (v > best) best = v;
  }
  for (const m of s.matchAll(/\b10\/100(\/1000)?\b/g))
    best = Math.max(best, m[1] ? 1000 : 100);
  if (/gigabit/.test(s)) best = Math.max(best, 1000);
  const classes: [number, string][] = [
    [100, "100 Mbps"],
    [1000, "1 Gbps"],
    [1250, "1 Gbps"],
    [2500, "2.5 Gbps"],
    [10000, "10 Gbps"],
    [25000, "25 Gbps"],
    [40000, "40 Gbps"],
    [100000, "100 Gbps"],
  ];
  for (const [v, label] of classes) if (best === v) return label;
  return null;
}

/** «Monomodo G.657.A2», «Multimodo OM4», «SMF» → «Monomodo», «Multimodo». */
export function normalizeFiberType(raw: string): string | null {
  const s = raw.toLowerCase();
  if (/monomodo|single|\bsmf\b|\bos[12]\b|9\/125/.test(s)) return "Monomodo";
  if (/multimodo|multi|\bmmf\b|\bom[1-5]\b|50\/125|62[.,]5/.test(s))
    return "Multimodo";
  return null;
}

/** «RJ45 Niquelado», «Duplex LC», «RP-SMA Macho», «M12 (4 pinos)» → «RJ45», «LC», «RP-SMA», «M12». */
export function normalizeConnector(raw: string): string | null {
  const s = raw.toLowerCase();
  if (/rj-?45/.test(s)) return "RJ45";
  if (/rj-?11|rj-?12/.test(s)) return "RJ11";
  if (/\blc\b/.test(s)) return "LC";
  if (/\bsc\b/.test(s)) return "SC";
  if (/\bfc\b/.test(s)) return "FC";
  if (/rp-?sma/.test(s)) return "RP-SMA";
  if (/\bsma\b/.test(s)) return "SMA";
  if (/\bn\s*(macho|f[eê]mea|type)|tipo n\b/.test(s)) return "N";
  if (/usb-?c|type-?c/.test(s)) return "USB-C";
  if (/\bm12\b/.test(s)) return "M12";
  if (/\bbnc\b/.test(s)) return "BNC";
  if (/hdmi/.test(s)) return "HDMI";
  return null;
}

/** Blindagem de cabos: «U/UTP», «F/UTP (Folha de Alumínio)», «S/FTP», «UTP (Sem blindagem)». */
export function normalizeShielding(raw: string): string | null {
  const s = raw.toLowerCase();
  if (/s\/ftp/.test(s)) return "S/FTP";
  if (/f\/ftp/.test(s)) return "F/FTP";
  if (/f\/utp/.test(s)) return "F/UTP";
  if (/u\/ftp/.test(s)) return "U/FTP";
  if (/u\/utp|\butp\b|sem blind/.test(s)) return "UTP (sem blindagem)";
  if (/\bftp\b/.test(s)) return "FTP";
  return null;
}

/** Categoria de cabo de rede: «Cat.6», «6A», «Categoria 6», «UTP Categoria 6» → «Cat 6», «Cat 6A». */
export function normalizeCableCategory(raw: string): string | null {
  const s = raw.trim();
  const m =
    s.match(/\bcat(?:egoria)?\.?\s*(5e|6a|6|7a|7|8)\b/i) ||
    s.match(/^(5e|6a|6|7a|7|8)$/i);
  return m ? `Cat ${m[1]!.toUpperCase()}` : null;
}

/** «8 Ω», «50 ohms», «75 Ohms (típico)», «100 ± 15 ohms» → «8 Ω», «50 Ω», «75 Ω», «100 Ω». */
export function normalizeImpedance(raw: string): string | null {
  const m = raw.match(/(\d+(?:[.,]\d+)?)\s*(?:±\s*\d+\s*)?(?:Ω|ohms?\b)/i);
  return m ? `${num(m[1]!)} Ω` : null;
}

/** Frequência de rádio: «868 MHz Jeweller», «2.4 GHz e 5 GHz», «125 kHz» → «868 MHz», «2.4 GHz + 5 GHz», «125 kHz». Rede elétrica (50/60 Hz) fica de fora. */
export function normalizeRadioFrequency(raw: string): string | null {
  const s = raw.replace(/,/g, ".");
  const found: string[] = [];
  for (const m of s.matchAll(/(\d+(?:\.\d+)?)\s*(k|m|g)hz\b/gi)) {
    const unit = m[2]!.toLowerCase();
    let n = Number(m[1]);
    if (unit === "m" && n >= 860 && n <= 870) n = 868;
    const label = `${fmt(n)} ${unit === "k" ? "kHz" : unit === "m" ? "MHz" : "GHz"}`;
    if (!found.includes(label)) found.push(label);
    if (found.length === 2) break;
  }
  return found.length ? found.join(" + ") : null;
}

/** Tipo de bateria: «LiFePO4 (Lítio Ferro Fosfato)», «Polímero de Lítio», «VRLA AGM chumbo» → «LiFePO4», «Polímero de lítio», «Chumbo-ácido». */
export function normalizeBatteryType(raw: string): string | null {
  const s = raw.toLowerCase();
  if (/lifepo/.test(s)) return "LiFePO4";
  if (/pol[ií]mero|li-?po\b/.test(s)) return "Polímero de lítio";
  if (/chumbo|\bagm\b|vrla|\bgel\b/.test(s)) return "Chumbo-ácido";
  if (/ni-?mh/.test(s)) return "NiMH";
  if (/alcalin/.test(s)) return "Alcalina";
  if (/li-?ion|i[õo]es de l[ií]tio/.test(s)) return "Iões de lítio";
  if (/l[ií]tio|li-?mno2|lithium/.test(s)) return "Lítio";
  return null;
}

/** Alimentação: «DC 12V / PoE (802.3af)», «AC 220 V», «Pilhas», «100~240 V» → «12 V + PoE», «230 V (rede)», «Pilhas». */
export function normalizePowerSupply(raw: string): string | null {
  const s = raw.toLowerCase().replace(/,/g, ".");
  const parts: string[] = [];
  if (/\b5\s*v\b|\busb\b/.test(s)) parts.push("5 V / USB");
  if (/\b12\s*v/.test(s) || /\bdc\s*12/.test(s)) parts.push("12 V");
  if (/\b24\s*v/.test(s) || /\bdc\s*24/.test(s)) parts.push("24 V");
  if (
    /\b(100|110|200|220|230|240)\s*(v|~|-|–)/.test(s) ||
    /\b(ac|vac)\s*(100|110|220|230)/.test(s)
  )
    parts.push("230 V (rede)");
  if (/\bpoe\b/.test(s)) parts.push("PoE");
  if (/\bpilhas?\b|\baa\b|\baaa\b|cr123|cr2032/.test(s)) parts.push("Pilhas");
  else if (/bateria/.test(s)) parts.push("Bateria");
  if (/solar/.test(s)) parts.push("Solar");
  return parts.length && parts.length <= 3 ? parts.join(" + ") : null;
}

/** Material: «Liga de alumínio», «Metal e Plástico», «ABS», «Aço inoxidável» → «Alumínio», «Metal e plástico», «Plástico», «Aço inoxidável». */
export function normalizeMaterial(raw: string): string | null {
  const s = raw.toLowerCase();
  const metal =
    /metal|alum[ií]nio|a[çc]o\b|inox|zinco|ferro|lat[ãa]o|zamak/.test(s);
  const plastic =
    /pl[áa]stic|\babs\b|policarbonato|\bpc\b|pvc|nylon|poliamida|polipropileno/.test(
      s,
    );
  if (metal && plastic) return "Metal e plástico";
  if (/inox/.test(s)) return "Aço inoxidável";
  if (/alum[ií]nio/.test(s)) return "Alumínio";
  if (/a[çc]o\b/.test(s)) return "Aço";
  if (metal) return "Metal";
  if (plastic) return "Plástico";
  if (/vidro/.test(s)) return "Vidro";
  return null;
}

/** O que deteta: «Fumo, temperatura e CO», «PIR (Infravermelho Passivo)», «Contacto Magnético» → «Fumo + Calor + CO», «Movimento», «Abertura». */
export function normalizeDetection(raw: string): string | null {
  const s = raw.toLowerCase();
  const parts: string[] = [];
  if (/fumo|fotoel|[óo]tico de fumo/.test(s)) parts.push("Fumo");
  if (/temperatura|calor|termovelo|termost[áa]tic/.test(s)) parts.push("Calor");
  if (/\bco\b|mon[óo]xido/.test(s)) parts.push("CO");
  if (/\bg[áa]s\b|metano|propano/.test(s)) parts.push("Gás");
  if (/inunda|fuga de [áa]gua|[áa]gua/.test(s)) parts.push("Inundação");
  if (/\bpir\b|movimento|infravermelho passivo|micro-?ondas/.test(s))
    parts.push("Movimento");
  if (/magn[ée]t|reed|abertura/.test(s)) parts.push("Abertura");
  if (/vidro|quebra/.test(s)) parts.push("Quebra de vidro");
  if (/vibra|choque|inclina/.test(s)) parts.push("Vibração");
  return parts.length ? parts.join(" + ") : null;
}

/** Interface de discos e memórias: «SATA 6 Gb/s», «NVMe PCIe 4.0», «USB 3.2» → «SATA», «NVMe», «USB». */
export function normalizeStorageInterface(raw: string): string | null {
  const s = raw.toLowerCase();
  if (/nvme|pcie/.test(s)) return "NVMe";
  if (/\bsas\b/.test(s)) return "SAS";
  if (/sata/.test(s)) return "SATA";
  if (/^usb|usb\s*[23]/.test(s)) return "USB";
  return null;
}

/** Formato de discos e cartões: «3.5"», «2,5 polegadas», «M.2 2280», «microSDXC» → «3,5"», «2,5"», «M.2», «microSD». */
export function normalizeStorageFormat(raw: string): string | null {
  const s = raw.toLowerCase();
  if (/m\.2/.test(s)) return "M.2";
  if (/micro\s*sd/.test(s)) return "microSD";
  if (/\bsd(hc|xc)?\b/.test(s)) return "SD";
  if (/\b3[.,]5\s*("|''|”|pol)/.test(s)) return '3,5"';
  if (/\b2[.,]5\s*("|''|”|pol)/.test(s)) return '2,5"';
  return null;
}

/** Portas PoE: «8 x 10/100 Mbps», «16 portas (máx. 200 W)», «4 Portas PoE+» → «8 portas». */
export function normalizePoePorts(raw: string): string | null {
  const m = raw.match(/^\s*(\d+)\s*(?:x|×|portas?)/i);
  return m ? `${Number(m[1])} portas` : null;
}

/** Débito de firewall/rede em Gbps: «400 Mbps», «6.5 Gbps» → «0.4 Gbps», «6.5 Gbps». */
export function normalizeThroughput(raw: string): string | null {
  const m = raw.replace(/,/g, ".").match(/(\d+(?:\.\d+)?)\s*(g|m)bps/i);
  if (!m) return null;
  const n = Number(m[1]) / (m[2]!.toLowerCase() === "m" ? 1000 : 1);
  return n > 0 ? `${fmt(n)} Gbps` : null;
}

/** Volume em litros: «0.5 Litros», «1 L», «0,75 litros» → «0.5 L», «1 L», «0.75 L». */
export function normalizeLiters(raw: string): string | null {
  const m = raw.match(/(\d+(?:[.,]\d+)?)\s*(?:l|litros?)\b/i);
  if (!m) return null;
  const n = parseAmount(m[1]!);
  return n > 0 ? `${fmt(n)} L` : null;
}

/** Só aceita o valor se for curto e sem números soltos de texto livre (para listas fechadas). */
function shortText(raw: string): string | null {
  return raw.length <= 32 ? raw : null;
}

export const STORE_ATTRIBUTES: AttributeDef[] = [
  {
    id: "tipo",
    label: "Tipo",
    sources: [
      "specs:tipo",
      "specs:dispositivo",
      "specs:producto",
      "Tipo",
      "Tipo de Dispositivo",
    ],
    normalize: shortText,
  },
  {
    id: "detecao",
    label: "Deteta",
    sources: [
      "specs:deteccion-de-incendio",
      "Tipo de Sensor",
      "Tipo de Deteção",
      "Deteção",
    ],
    normalize: normalizeDetection,
  },
  {
    id: "resolucao",
    label: "Resolução",
    sources: [
      "specs:resolucion-maxima",
      "specs:camara",
      "Resolução Máxima",
      "Resolução",
    ],
    normalize: normalizeResolution,
    numeric: { unit: "MP", step: 1 },
    defaultMode: "range",
  },
  {
    id: "uso",
    label: "Interior / exterior",
    sources: ["specs:uso", "Utilização", "Uso", "Ambiente de Uso", "Aplicação"],
    normalize: normalizeIndoorOutdoor,
  },
  {
    id: "lente",
    label: "Lente",
    sources: ["specs:lente", "Lente"],
    normalize: normalizeLens,
    numeric: { unit: "mm", step: 0.1 },
    defaultMode: "range",
  },
  {
    id: "iluminacao",
    label: "Visão noturna",
    sources: ["specs:tipo-iluminacion", "specs:tipo-de-iluminacion"],
    normalize: shortText,
  },
  {
    id: "alcance",
    label: "Alcance noturno",
    sources: [
      "specs:alcance-iluminacion",
      "specs:alcance-de-iluminacion",
      "Alcance Infravermelho",
      "Visão Noturna",
    ],
    normalize: normalizeMeters,
    numeric: { unit: "m", step: 1 },
    defaultMode: "range",
  },
  {
    id: "alcance_detecao",
    label: "Alcance de deteção",
    sources: [
      "Alcance de Deteção",
      "Alcance de Detecção",
      "Distância de Deteção",
    ],
    normalize: normalizeMetersRange,
    numeric: { unit: "m", step: 1 },
    defaultMode: "range",
  },
  {
    id: "protecao",
    label: "Proteção à água e pó",
    sources: [
      "specs:proteccion-ip",
      "specs:proteccion",
      "Grau de Proteção",
      "Proteção",
    ],
    normalize: normalizeIp,
  },
  {
    id: "ligacao",
    label: "Ligação",
    sources: [
      "specs:comunicacion",
      "specs:comunicacion-principal",
      "Conectividade",
      "Conetividade",
      "Comunicação",
    ],
    normalize: normalizeConnectivity,
  },
  {
    id: "frequencia",
    label: "Frequência rádio",
    sources: ["Frequência", "Frequência de Rádio", "Frequência RFID"],
    normalize: normalizeRadioFrequency,
  },
  {
    id: "alimentacao",
    label: "Alimentação",
    sources: ["specs:alimentacion", "Alimentação"],
    normalize: normalizePowerSupply,
  },
  { id: "poe", label: "PoE", sources: ["specs:poe"], normalize: shortText },
  {
    id: "canais",
    label: "Canais",
    sources: ["specs:canales", "Canais IP", "Canais"],
    normalize: normalizeChannels,
    numeric: { unit: "canais", step: 1 },
  },
  {
    id: "portas",
    label: "Portas de rede",
    sources: ["Portas RJ45", "Portas Ethernet"],
    normalize: normalizePorts,
    numeric: { unit: "portas", step: 1 },
  },
  {
    id: "portas_poe",
    label: "Portas PoE",
    sources: ["Portas PoE"],
    normalize: normalizePoePorts,
    numeric: { unit: "portas", step: 1 },
  },
  {
    id: "orcamento_poe",
    label: "Potência PoE total",
    sources: ["Orçamento PoE", "Potência PoE Total", "Potência PoE"],
    normalize: normalizePower,
    numeric: { unit: "W", step: 1 },
    defaultMode: "range",
  },
  {
    id: "velocidade",
    label: "Velocidade de rede",
    sources: [
      "Velocidade",
      "Velocidade de Transmissão",
      "Taxa de Transferência",
    ],
    normalize: normalizeNetworkSpeed,
  },
  {
    id: "fibra",
    label: "Tipo de fibra",
    sources: ["Tipo de Fibra", "Modo de Fibra"],
    normalize: normalizeFiberType,
  },
  {
    id: "armazenamento",
    label: "Cartão de memória",
    sources: ["specs:almacenamiento_interno", "Armazenamento"],
    normalize: normalizeMicroSd,
  },
  {
    id: "capacidade_armazenamento",
    label: "Capacidade",
    sources: ["Capacidade", "Capacidade de Armazenamento", "specs:capacidad"],
    normalize: normalizeStorageCapacity,
    sortValue: storageCapacityOrder,
  },
  {
    id: "interface_armazenamento",
    label: "Interface",
    sources: ["Interface"],
    normalize: normalizeStorageInterface,
  },
  {
    id: "formato_armazenamento",
    label: "Formato",
    sources: ["Formato", "Fator de Forma"],
    normalize: normalizeStorageFormat,
  },
  {
    id: "grau",
    label: "Grau de segurança",
    sources: ["specs:grado", "Grau", "Grau de Segurança", "Certificação"],
    normalize: normalizeGrade,
  },
  {
    id: "gama",
    label: "Gama",
    sources: ["specs:gama", "Gama"],
    normalize: shortText,
  },
  {
    id: "hub",
    label: "Precisa de hub",
    sources: ["specs:requiere-gateway-hub"],
    normalize: shortText,
  },
  {
    id: "tecnologia",
    label: "Tecnologia",
    sources: ["specs:tecnologia"],
    normalize: shortText,
  },
  {
    id: "rfid",
    label: "Cartões compatíveis",
    sources: ["specs:tecnologia-rfid"],
    normalize: shortText,
  },
  {
    id: "cartoes",
    label: "Capacidade de cartões",
    sources: ["Capacidade de Cartões", "Capacidade de Utilizadores"],
    normalize: normalizeCardCount,
    numeric: { unit: "cartões", step: 1 },
    defaultMode: "range",
  },
  {
    id: "acesso",
    label: "Modo de acesso",
    sources: ["specs:modos-de-acceso"],
    normalize: shortText,
  },
  {
    id: "ecra",
    label: "Ecrã",
    sources: ["specs:monitor"],
    normalize: shortText,
  },
  {
    id: "tamanho_ecra",
    label: "Tamanho do ecrã",
    sources: ["Tamanho do Ecrã", "Ecrã", "specs:pantalla", "Tamanho"],
    normalize: normalizeScreenSize,
    numeric: { unit: "polegadas", step: 0.1 },
    defaultMode: "range",
  },
  {
    id: "montagem",
    label: "Montagem",
    sources: ["specs:montaje", "Montagem", "Formato", "specs:instalacion"],
    normalize: normalizeMounting,
  },
  {
    id: "bateria",
    label: "Capacidade da bateria",
    sources: [
      "Capacidade Nominal",
      "specs:capacidad-nominal",
      "Capacidade da Bateria",
      "Capacidade",
      "specs:capacidad",
      "Bateria",
    ],
    normalize: normalizeBatteryCapacity,
    numeric: { unit: "Ah", step: 0.1 },
    defaultMode: "range",
  },
  {
    id: "tipo_bateria",
    label: "Tipo de bateria",
    sources: ["Tipo de Bateria", "Química"],
    normalize: normalizeBatteryType,
  },
  {
    id: "capacidade",
    label: "Capacidade de energia",
    sources: ["specs:capacidad", "Capacidade"],
    normalize: normalizeEnergyCapacity,
  },
  {
    id: "potencia",
    label: "Potência",
    sources: [
      "Potência Nominal",
      "Potência",
      "Potência Máxima",
      "specs:potencia",
    ],
    normalize: normalizePower,
    numeric: { unit: "W", step: 1 },
    defaultMode: "range",
  },
  {
    id: "tensao",
    label: "Tensão",
    sources: [
      "Tensão de Saída",
      "specs:tension-salida",
      "Tensão Nominal",
      "Tensão",
    ],
    normalize: normalizeVoltage,
    numeric: { unit: "V", step: 0.1 },
    defaultMode: "range",
  },
  {
    id: "impedancia",
    label: "Impedância",
    sources: ["Impedância"],
    normalize: normalizeImpedance,
  },
  {
    id: "comprimento",
    label: "Comprimento",
    sources: ["Comprimento", "specs:longitud", "Comprimento do Cabo"],
    normalize: normalizeLength,
    numeric: { unit: "m", step: 0.1 },
    defaultMode: "range",
  },
  {
    id: "categoria_cabo",
    label: "Categoria do cabo",
    sources: ["specs:categoria-velocidad", "Categoria", "Tipo de Cabo"],
    normalize: normalizeCableCategory,
  },
  {
    id: "blindagem",
    label: "Blindagem",
    sources: ["Blindagem", "Tipo de Cabo"],
    normalize: normalizeShielding,
  },
  {
    id: "conector",
    label: "Conector",
    sources: ["Conector", "Conectores", "Tipo de Conector"],
    normalize: normalizeConnector,
  },
  {
    id: "debito_firewall",
    label: "Débito de firewall",
    sources: ["Throughput Firewall", "Débito Firewall", "Throughput"],
    normalize: normalizeThroughput,
    numeric: { unit: "Gbps", step: 0.1 },
    defaultMode: "range",
  },
  {
    id: "volume",
    label: "Capacidade (litros)",
    sources: ["Capacidade do tanque", "Volume", "Capacidade"],
    normalize: normalizeLiters,
    numeric: { unit: "L", step: 0.1 },
    defaultMode: "range",
  },
  {
    id: "material",
    label: "Material",
    sources: ["Material", "Material da Caixa", "Materiais"],
    normalize: normalizeMaterial,
  },
  {
    id: "cor",
    label: "Cor",
    sources: ["specs:color", "Cor"],
    normalize: normalizeColor,
  },
];

/**
 * Chaves de `specifications` que os filtros leem, para pedir ao servidor só essas:
 * `keys` = chaves de topo; `specKeys` = chaves dentro do JSON `specs` do fornecedor
 * (fontes «specs:chave», sem o prefixo). Derivado de STORE_ATTRIBUTES: não manter listas à parte.
 */
export function attributeSourceKeys(attributes: AttributeDef[] = STORE_ATTRIBUTES): {
  keys: string[];
  specKeys: string[];
} {
  const keys = new Set<string>();
  const specKeys = new Set<string>();
  for (const attr of attributes) {
    for (const src of attr.sources) {
      if (src.startsWith("specs:")) specKeys.add(src.slice(6));
      else keys.add(src);
    }
  }
  return { keys: [...keys], specKeys: [...specKeys] };
}

const ATTR_BY_ID = new Map(STORE_ATTRIBUTES.map((a) => [a.id, a]));

/** Filtros ativos: id da característica → chaves dos valores escolhidos. */
export type AttributeFilters = Record<string, string[]>;

export interface AttributeFacet {
  id: string;
  label: string;
  /** `range` = barra de intervalo (ver `range`); por omissão, caixas de seleção. */
  kind?: "list" | "range" | undefined;
  /** Só `list`: valores com contagens. Numa barra fica vazio. */
  values: { key: string; label: string; count: number }[];
  /**
   * Só `range`: limites de todos os produtos da categoria (não mudam com os outros filtros,
   * para a barra não saltar) e `count` = produtos dentro do intervalo escolhido que cumprem
   * os outros filtros.
   */
  range?: AttributeRange | undefined;
}

/** Barra de intervalo de uma característica numérica. */
export interface AttributeRange {
  min: number;
  max: number;
  unit: string;
  step: number;
  /** Produtos dentro do intervalo escolhido que cumprem os outros filtros. */
  count: number;
  /**
   * Pontos onde a barra pára: os números que existem na categoria (pontas incluídas),
   * por ordem. A barra salta de valor real em valor real, para não haver zonas vazias
   * (ex.: 2–16 MP e um único de 36 MP não deixam metade da barra sem produtos).
   */
  stops: number[];
  /** Intervalos dos produtos que cumprem os outros filtros, com quantos há de cada (contagem ao vivo). */
  options: { lo: number; hi: number; count: number }[];
}

/** Produtos de `options` que tocam no intervalo [min, max] (sem limites = todos). */
export function countInRange(
  options: AttributeRange["options"],
  range: { min?: number | undefined; max?: number | undefined },
): number {
  let n = 0;
  for (const o of options) {
    if (range.min !== undefined && o.hi < range.min) continue;
    if (range.max !== undefined && o.lo > range.max) continue;
    n += o.count;
  }
  return n;
}

function rangeOptions(
  values: Iterable<[string, number]>,
): AttributeRange["options"] {
  const out: AttributeRange["options"] = [];
  for (const [key, count] of values) {
    const iv = numericInterval(key);
    if (iv && count > 0) out.push({ lo: iv[0], hi: iv[1], count });
  }
  return out;
}

/** Tipo efetivo de uma característica nesta loja (barra só onde há número). */
export function attributeFilterMode(
  attr: AttributeDef,
  modes: AttributeFilterModes | undefined,
): AttributeFilterMode {
  const chosen = modes?.[attr.id] ?? attr.defaultMode ?? "list";
  return chosen === "range" && !attr.numeric ? "list" : chosen;
}

/**
 * Normaliza a escolha guardada pela loja: só ids conhecidos e tipos válidos,
 * e «range» só em características numéricas. Guarda-se só o que difere do padrão.
 */
export function parseAttributeFilterModes(raw: unknown): AttributeFilterModes {
  const out: AttributeFilterModes = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  const obj = raw as Record<string, unknown>;
  for (const attr of STORE_ATTRIBUTES) {
    const v = obj[attr.id];
    if (v !== "list" && v !== "range" && v !== "hidden") continue;
    if (v === "range" && !attr.numeric) continue;
    if (v === (attr.defaultMode ?? "list")) continue;
    out[attr.id] = v;
  }
  return out;
}

/**
 * Intervalo numérico de um valor normalizado: «2.8–12 mm (varifocal)» → [2.8, 12],
 * «4 mm» → [4, 4], «8 MP» → [8, 8]. Aceita também a chave (minúsculas).
 */
export function numericInterval(value: string): [number, number] | null {
  const m = value.match(/(\d+(?:\.\d+)?)(?:\s*[–-]\s*(\d+(?:\.\d+)?))?/);
  if (!m) return null;
  const lo = Number(m[1]);
  const hi = m[2] !== undefined ? Number(m[2]) : lo;
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return null;
  return lo <= hi ? [lo, hi] : [hi, lo];
}

const RANGE_PREFIX = "range:";

/**
 * Um filtro de intervalo guarda-se como um único valor da característica
 * («range:2.8:12»; lado vazio = sem limite), para seguir pelos mesmos caminhos que as
 * caixas de seleção (chave de cache, contagem de filtros ativos, limpar ao mudar de categoria).
 */
export function rangeFilterValue(
  min: number | undefined,
  max: number | undefined,
): string {
  return `${RANGE_PREFIX}${min ?? ""}:${max ?? ""}`;
}

export function parseRangeFilterValue(
  value: string,
): { min?: number; max?: number } | null {
  if (!value.startsWith(RANGE_PREFIX)) return null;
  const [a = "", b = ""] = value.slice(RANGE_PREFIX.length).split(":");
  const min = a === "" ? undefined : Number(a);
  const max = b === "" ? undefined : Number(b);
  if (
    (min !== undefined && !Number.isFinite(min)) ||
    (max !== undefined && !Number.isFinite(max))
  )
    return null;
  return {
    ...(min !== undefined ? { min } : {}),
    ...(max !== undefined ? { max } : {}),
  };
}

/** O intervalo do produto toca no intervalo escolhido? (uma varifocal 2,8–12 mm serve quem pede 4–6 mm) */
function intervalMatches(
  key: string,
  range: { min?: number; max?: number },
): boolean {
  const iv = numericInterval(key);
  if (!iv) return false;
  if (range.min !== undefined && iv[1] < range.min) return false;
  if (range.max !== undefined && iv[0] > range.max) return false;
  return true;
}

/** O valor (chave) do produto cumpre os valores escolhidos (lista ou intervalo)? */
function valueMatches(
  key: string,
  wanted: readonly string[] | ReadonlySet<string>,
): boolean {
  for (const w of wanted) {
    const range = parseRangeFilterValue(w);
    if (range ? intervalMatches(key, range) : w === key) return true;
  }
  return false;
}

function formatNumber(n: number): string {
  return n.toLocaleString("pt-PT", { maximumFractionDigits: 2 });
}

/** «2,8 – 12 mm», «a partir de 4 MP», «até 30 m». */
export function formatAttributeRange(
  id: string,
  range: { min?: number | undefined; max?: number | undefined },
): string {
  const unit = ATTR_BY_ID.get(id)?.numeric?.unit;
  const u = unit ? ` ${unit}` : "";
  if (range.min !== undefined && range.max !== undefined)
    return range.min === range.max
      ? `${formatNumber(range.min)}${u}`
      : `${formatNumber(range.min)} – ${formatNumber(range.max)}${u}`;
  if (range.min !== undefined)
    return `a partir de ${formatNumber(range.min)}${u}`;
  if (range.max !== undefined) return `até ${formatNumber(range.max)}${u}`;
  return "";
}

const MAX_VALUE_LENGTH = 120;
const MAX_DISTINCT = 25;

function stripAccents(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/** Chave estável de um valor (sem acentos, minúsculas, espaços e «50m» = «50 m»). */
export function attributeValueKey(value: string): string {
  return stripAccents(value)
    .toLowerCase()
    .replace(/(\d)\s*(m|mm|mpx|v|a|w|ah|wh)\b/g, "$1 $2")
    .replace(/\)+$/g, ")")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanLabel(value: string): string {
  let v = value
    .replace(/\s+/g, " ")
    .replace(/\){2,}$/g, ")")
    .trim();
  // «EXTERIOR» → «Exterior» (mantém siglas curtas como «IP67», «PoE», «IR»)
  if (v.length > 4 && v === v.toUpperCase() && /[A-Z]{4}/.test(v)) {
    v = v.charAt(0) + v.slice(1).toLowerCase();
  }
  return v.replace(/(\d)(m|mm)\b/g, "$1 $2");
}

/** JSON `specs` dos feeds (por vezes vem com aspas duplicadas de CSV ou como texto dentro de texto). */
export function parseSupplierSpecs(
  raw: unknown,
): Record<string, unknown> | null {
  if (raw && typeof raw === "object" && !Array.isArray(raw))
    return raw as Record<string, unknown>;
  if (typeof raw !== "string") return null;
  const t = raw.trim();
  if (!t.startsWith("{")) return null;
  for (const candidate of [t, t.replace(/""/g, '"')]) {
    try {
      let parsed: unknown = JSON.parse(candidate);
      if (typeof parsed === "string") parsed = JSON.parse(parsed);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
        return parsed as Record<string, unknown>;
    } catch {
      /* tenta a próxima forma */
    }
  }
  return null;
}

function usableValue(v: unknown): string | null {
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (typeof v !== "string") return null;
  const s = v.replace(/\s+/g, " ").trim();
  if (!s || s.length > MAX_VALUE_LENGTH) return null;
  if (/^(n\/?a|-|—|value|null|undefined)$/i.test(s)) return null;
  return s;
}

/** Valores de cada característica de um produto (id → {key,label}). */
export function extractProductAttributes(
  specifications: unknown,
): Map<string, { key: string; label: string }> {
  const out = new Map<string, { key: string; label: string }>();
  if (
    !specifications ||
    typeof specifications !== "object" ||
    Array.isArray(specifications)
  )
    return out;
  const top = specifications as Record<string, unknown>;
  const supplier = parseSupplierSpecs(top["specs"]);
  for (const attr of STORE_ATTRIBUTES) {
    for (const src of attr.sources) {
      const raw = src.startsWith("specs:")
        ? supplier?.[src.slice(6)]
        : top[src];
      const text = usableValue(raw);
      if (!text) continue;
      const value = attr.normalize ? attr.normalize(text) : text;
      if (!value) continue;
      out.set(attr.id, {
        key: attributeValueKey(value),
        label: cleanLabel(value),
      });
      break;
    }
  }
  return out;
}

function naturalCompare(a: string, b: string) {
  return a.localeCompare(b, "pt", { numeric: true, sensitivity: "base" });
}

/**
 * Facetas da lista de produtos (normalmente: os da categoria escolhida).
 * Só mostra características presentes em pelo menos 3 produtos e 20% da lista,
 * com 2 a 25 valores diferentes, a maioria partilhados por mais de um produto.
 */
export function buildAttributeFacets(
  rows: { specifications?: unknown }[],
  modes?: AttributeFilterModes,
): AttributeFacet[] {
  if (rows.length < 2) return [];
  const perAttr = new Map<
    string,
    Map<string, { label: string; count: number }>
  >();
  const covered = new Map<string, number>();
  for (const r of rows) {
    for (const [id, v] of extractProductAttributes(r.specifications)) {
      covered.set(id, (covered.get(id) || 0) + 1);
      let values = perAttr.get(id);
      if (!values) perAttr.set(id, (values = new Map()));
      const cur = values.get(v.key);
      if (cur) cur.count++;
      else values.set(v.key, { label: v.label, count: 1 });
    }
  }
  const minCover = Math.max(3, Math.ceil(rows.length * 0.2));
  const facets: AttributeFacet[] = [];
  for (const attr of STORE_ATTRIBUTES) {
    const mode = attributeFilterMode(attr, modes);
    if (mode === "hidden") continue;
    const values = perAttr.get(attr.id);
    if (!values || (covered.get(attr.id) || 0) < minCover) continue;
    if (mode === "range") {
      // Barra: basta haver números diferentes (sem limite de valores distintos).
      const options = rangeOptions(
        Array.from(values, ([key, v]) => [key, v.count] as [string, number]),
      );
      const withNumber = options.reduce((n, o) => n + o.count, 0);
      const stops = [...new Set(options.flatMap((o) => [o.lo, o.hi]))].sort(
        (a, b) => a - b,
      );
      const min = stops[0] ?? 0;
      const max = stops[stops.length - 1] ?? 0;
      if (withNumber < minCover || stops.length < 2) continue;
      facets.push({
        id: attr.id,
        label: attr.label,
        kind: "range",
        values: [],
        range: {
          min,
          max,
          unit: attr.numeric!.unit,
          step: attr.numeric!.step,
          count: withNumber,
          stops,
          options,
        },
      });
      continue;
    }
    if (values.size < 2 || values.size > MAX_DISTINCT) continue;
    // Valores soltos (1 produto cada) não ajudam a filtrar: exige que a maior parte
    // dos produtos caia em valores partilhados e pelo menos 2 desses valores.
    const shared = Array.from(values.values()).filter((v) => v.count >= 2);
    const inShared = shared.reduce((n, v) => n + v.count, 0);
    if (shared.length < 2 || inShared < (covered.get(attr.id) || 0) * 0.7)
      continue;
    facets.push({
      id: attr.id,
      label: attr.label,
      kind: "list",
      values: Array.from(values, ([key, v]) => ({
        key,
        label: v.label,
        count: v.count,
      })).sort((a, b) =>
        attr.sortValue
          ? attr.sortValue(a.label) - attr.sortValue(b.label) ||
            naturalCompare(a.label, b.label)
          : naturalCompare(a.label, b.label),
      ),
    });
  }
  return facets;
}

export function hasAttributeFilters(
  filters: AttributeFilters | undefined,
): boolean {
  return !!filters && Object.values(filters).some((v) => v.length > 0);
}

/** O produto cumpre todos os filtros de característica ativos? */
export function matchesAttributeFilters(
  specifications: unknown,
  filters: AttributeFilters | undefined,
): boolean {
  if (!hasAttributeFilters(filters)) return true;
  const attrs = extractProductAttributes(specifications);
  for (const [id, wanted] of Object.entries(filters!)) {
    if (!wanted.length) continue;
    const v = attrs.get(id);
    if (!v || !valueMatches(v.key, wanted)) return false;
  }
  return true;
}

/** Linha leve de um produto para contar filtros: característica → chave do valor, marca e preço. */
export interface FacetCountRow {
  attrs: Map<string, string>;
  brandKey: string;
  price: number | null;
}

/** Prepara as linhas uma vez (ao ler a categoria), para as contagens não repetirem a leitura das especificações. */
export function prepareFacetRows(
  rows: {
    specifications?: unknown;
    brand?: string | null | undefined;
    base_price?: number | null | undefined;
  }[],
): FacetCountRow[] {
  return rows.map((r) => {
    const attrs = new Map<string, string>();
    for (const [id, v] of extractProductAttributes(r.specifications))
      attrs.set(id, v.key);
    return {
      attrs,
      brandKey: brandKey(r.brand),
      price: typeof r.base_price === "number" ? r.base_price : null,
    };
  });
}

/** Filtros escolhidos que restringem as contagens. */
export interface FacetSelection {
  attributes?: AttributeFilters | undefined;
  /** Marcas escolhidas (nomes mostrados; comparadas por `brandKey`). */
  brands?: string[] | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
}

export interface FacetValueCounts {
  /** id da característica → chave do valor → n.º de produtos. */
  attributes: Map<string, Map<string, number>>;
  /** `brandKey` → n.º de produtos. */
  brands: Map<string, number>;
}

const BRAND_DIMENSION = "\u0000brand";

/**
 * Contagens dependentes: cada valor conta os produtos que cumprem todos os OUTROS filtros
 * ativos (outras características, marca e preço). O filtro que se está a contar não se
 * restringe a si próprio, para se poderem juntar valores (OU dentro do mesmo filtro).
 * Uma passagem pelas linhas: produto que falha 0 filtros conta em todos; que falha 1
 * conta só nesse; que falha 2 ou mais não conta.
 */
export function countFacetValues(
  rows: FacetCountRow[],
  selection: FacetSelection = {},
): FacetValueCounts {
  const active = Object.entries(selection.attributes || {})
    .filter(([, wanted]) => wanted.length > 0)
    .map(([id, wanted]) => [id, new Set(wanted)] as const);
  const brands = selection.brands?.length
    ? new Set(selection.brands.map((b) => brandKey(b)))
    : null;
  const { minPrice, maxPrice } = selection;
  const out: FacetValueCounts = {
    attributes: new Map(),
    brands: new Map(),
  };

  for (const row of rows) {
    if (minPrice !== undefined && (row.price === null || row.price < minPrice))
      continue;
    if (maxPrice !== undefined && (row.price === null || row.price > maxPrice))
      continue;
    let failed: string | null = null;
    let failures = 0;
    for (const [id, wanted] of active) {
      const v = row.attrs.get(id);
      if (v === undefined || !valueMatches(v, wanted)) {
        failed = id;
        if (++failures > 1) break;
      }
    }
    if (failures > 1) continue;
    if (brands && !brands.has(row.brandKey)) {
      if (failures > 0) continue;
      failed = BRAND_DIMENSION;
    }
    if (failed === null || failed === BRAND_DIMENSION) {
      if (row.brandKey)
        out.brands.set(row.brandKey, (out.brands.get(row.brandKey) || 0) + 1);
    }
    if (failed === BRAND_DIMENSION) continue;
    for (const [id, key] of row.attrs) {
      if (failed !== null && failed !== id) continue;
      let values = out.attributes.get(id);
      if (!values) out.attributes.set(id, (values = new Map()));
      values.set(key, (values.get(key) || 0) + 1);
    }
  }
  return out;
}

/**
 * As mesmas características e valores, pela mesma ordem (a lista de filtros não salta),
 * com as contagens recalculadas para os filtros escolhidos. Valores sem produtos ficam com 0.
 */
export function countAttributeFacets(
  facets: AttributeFacet[],
  rows: FacetCountRow[],
  selection: FacetSelection = {},
  counts: FacetValueCounts = countFacetValues(rows, selection),
): AttributeFacet[] {
  return facets.map((facet) => {
    if (facet.kind === "range" && facet.range) {
      // Produtos que cumprem os OUTROS filtros (a barra não se restringe a si própria),
      // para a barra contar ao vivo enquanto se arrasta.
      const options = rangeOptions(counts.attributes.get(facet.id) || []);
      const chosen = (selection.attributes?.[facet.id] || [])
        .map(parseRangeFilterValue)
        .find(Boolean);
      return {
        ...facet,
        range: {
          ...facet.range,
          options,
          count: countInRange(options, chosen || {}),
        },
      };
    }
    const values = counts.attributes.get(facet.id);
    return {
      ...facet,
      values: facet.values.map((v) => ({
        ...v,
        count: values?.get(v.key) || 0,
      })),
    };
  });
}

export function attributeLabel(id: string): string {
  return ATTR_BY_ID.get(id)?.label || id;
}

/** Filtros sem listas vazias (ou undefined se não sobrar nenhum). */
export function compactAttributeFilters(
  filters: AttributeFilters | undefined,
): AttributeFilters | undefined {
  if (!filters) return undefined;
  const out: AttributeFilters = {};
  for (const [id, values] of Object.entries(filters))
    if (values.length) out[id] = values;
  return Object.keys(out).length ? out : undefined;
}

/** Chave estável para caches (ordem independente). */
export function attributeFiltersKey(
  filters: AttributeFilters | undefined,
): string {
  const c = compactAttributeFilters(filters);
  if (!c) return "";
  return Object.keys(c)
    .sort()
    .map((id) => `${id}=${[...c[id]!].sort().join(",")}`)
    .join("|");
}

/** Filtros com os valores de uma característica trocados (lista vazia = característica retirada). */
export function withAttributeValues(
  filters: AttributeFilters | undefined,
  id: string,
  values: string[],
): AttributeFilters | undefined {
  return compactAttributeFilters({ ...(filters || {}), [id]: values });
}
