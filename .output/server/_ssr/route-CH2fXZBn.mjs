import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { a as useLocation$1, i as Outlet$1, s as useParams$1 } from "./router-compat-C2yEE0AY.mjs";
import { t as supabase } from "./client-47dmfLgg.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { n as safeStorageGet, r as safeStorageSet } from "./safeBrowser-BSTr5WP2.mjs";
import { t as useQuery } from "../_libs/tanstack__react-query.mjs";
import "../_libs/sonner.mjs";
import { t as usePublicStoreSettings } from "./useStoreSettings-DQ-Z-BKl.mjs";
import { t as j } from "../_libs/next-themes.mjs";
import { a as setStoreMetaTarget, d as watchStoreMetaConsent, i as readStoreConsent, r as onStoreConsentChange, s as storeConsentKey, u as trackStorePageView } from "./storeMetaPixel-BjQgwY2F.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/route-CH2fXZBn.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var STORE_LEAD_TIME_MODES = [
	"in_stock",
	"quick_delivery",
	"made_to_order"
];
function isMode(v) {
	return v === "in_stock" || v === "quick_delivery" || v === "made_to_order" || v === "unavailable";
}
function isLeadTimeMode(v) {
	return v === "in_stock" || v === "quick_delivery" || v === "made_to_order";
}
function cleanLeadTime(v) {
	if (typeof v !== "string") return null;
	const t = v.replace(/\s+/g, " ").trim();
	return t ? t.slice(0, 60) : null;
}
/** Lê metadata.store_availability (ou o valor já extraído). null = produto sem configuração. */
function parseStoreAvailability(raw) {
	if (!raw || typeof raw !== "object") return null;
	const obj = raw;
	if (!isMode(obj["mode"])) return null;
	return {
		mode: obj["mode"],
		leadTime: isLeadTimeMode(obj["mode"]) ? cleanLeadTime(obj["lead_time"]) : null
	};
}
/**
* Ícone do separador do browser (favicon) de cada loja, em
* store_settings.product_page_config.favicon_url. Vazio = ícone da plataforma.
*/
function parseFaviconUrl(raw) {
	if (typeof raw !== "string") return "";
	const value = raw.trim();
	if (!value || value.length > 1e3 || /[\s"'<>]/.test(value)) return "";
	try {
		return new URL(value).protocol === "https:" ? value : "";
	} catch {
		return "";
	}
}
var ICON_LINKS = "link[rel=\"icon\"], link[rel=\"shortcut icon\"], link[rel=\"apple-touch-icon\"]";
/**
* Troca os ícones da página pelos da loja e devolve a função que repõe os anteriores.
* Altera as etiquetas existentes em vez de as remover, porque são geridas pelo React (__root.tsx).
*/
function applyStoreFavicon(url, head = document.head) {
	const undo = [];
	const links = Array.from(head.querySelectorAll(ICON_LINKS));
	for (const link of links) {
		const before = [
			"href",
			"type",
			"sizes"
		].map((name) => [name, link.getAttribute(name)]);
		link.setAttribute("href", url);
		link.removeAttribute("type");
		link.removeAttribute("sizes");
		undo.push(() => {
			for (const [name, value] of before) if (value === null) link.removeAttribute(name);
			else link.setAttribute(name, value);
		});
	}
	for (const rel of ["icon", "apple-touch-icon"]) {
		if (links.some((link) => link.rel.split(" ").includes(rel))) continue;
		const link = document.createElement("link");
		link.rel = rel;
		link.href = url;
		head.appendChild(link);
		undo.push(() => link.remove());
	}
	return () => undo.forEach((restore) => restore());
}
/** Mostra o ícone desta loja no separador enquanto a loja está aberta; ao sair volta o da plataforma. */
function StoreFavicon({ url }) {
	(0, import_react.useEffect)(() => url ? applyStoreFavicon(url) : void 0, [url]);
	return null;
}
/** Põe o GA4 de acordo com a resposta desta loja, mesmo que já tenha sido carregado antes. */
function syncAnalyticsConsent() {
	const w = window;
	const allowed = readStoreConsent()?.analytics === true;
	if (allowed) w.__fcLoadGA?.();
	w.gtag?.("consent", "update", { analytics_storage: allowed ? "granted" : "denied" });
}
/** Mede a loja com o pixel dela. Sem pixel nas definições, a loja não carrega nada da Meta. */
function StoreMetaPixel({ workspaceId }) {
	const { pathname } = useLocation$1();
	const { data, isSuccess, isError } = usePublicStoreSettings(workspaceId);
	const pixelId = data?.facebook_pixel_id?.trim() ?? "";
	const resolved = !!workspaceId && (isSuccess || isError);
	(0, import_react.useEffect)(() => watchStoreMetaConsent(), []);
	const consentKey = storeConsentKey(pathname);
	(0, import_react.useEffect)(() => {
		syncAnalyticsConsent();
		return onStoreConsentChange(syncAnalyticsConsent);
	}, [consentKey]);
	(0, import_react.useEffect)(() => () => setStoreMetaTarget(void 0), [workspaceId]);
	(0, import_react.useEffect)(() => {
		if (resolved) setStoreMetaTarget(pixelId ? {
			workspaceId,
			pixelId
		} : null);
	}, [
		resolved,
		pixelId,
		workspaceId
	]);
	(0, import_react.useEffect)(() => trackStorePageView(), [pathname]);
	return null;
}
/** Valor a partir do qual a loja pede proposta; null = sem limite. */
function parseQuoteAboveAmount(raw) {
	const n = typeof raw === "number" ? raw : typeof raw === "string" && raw.trim() !== "" ? Number(raw.replace(",", ".")) : NaN;
	if (!Number.isFinite(n) || n <= 0) return null;
	return Math.round(Math.min(n, 1e8) * 100) / 100;
}
function num(n) {
	const v = Number(n.replace(",", "."));
	return Number.isFinite(v) ? String(v) : n;
}
/** «4 Megapixel», «8 MP (4K)», «2 Mpx», «4K», «1080p» → «4 MP». */
function normalizeResolution(raw) {
	const s = raw.toLowerCase();
	const mp = s.match(/(\d+(?:[.,]\d+)?)\s*(?:mp\b|mpx|megap|mega\s*p)/);
	if (mp) return `${Math.max(1, Math.round(Number(mp[1].replace(",", "."))))} MP`;
	if (/\b(4k|uhd|3840\s*[x×]\s*2160)\b/.test(s)) return "8 MP";
	if (/\b(1080p|full\s*hd|1920\s*[x×]\s*1080)\b/.test(s)) return "2 MP";
	if (/\b2560\s*[x×]\s*1440\b/.test(s)) return "4 MP";
	return null;
}
/** «2.8mm», «4.0 mm», «2.8 ~ 12 mm Motorizada» → «2.8 mm», «4 mm», «2.8–12 mm (varifocal)». */
function normalizeLens(raw) {
	const range = raw.match(/(\d+(?:[.,]\d+)?)\s*(?:~|-|–|a)\s*(\d+(?:[.,]\d+)?)\s*mm/i);
	if (range) return `${num(range[1])}–${num(range[2])} mm (varifocal)`;
	const one = raw.match(/(\d+(?:[.,]\d+)?)\s*mm/i);
	return one ? `${num(one[1])} mm` : null;
}
/** «IP67 (Impermeável)», «Ip67 / nema 4x» → «IP67»; «Apta para interior» → «Interior». */
function normalizeIp(raw) {
	const m = raw.toUpperCase().match(/\bIP\s?([0-9X]\d)\b/);
	if (m) return `IP${m[1]}`;
	return /interior/i.test(raw) ? "Interior" : null;
}
/** «Até 30 metros», «Infravermelhos até 15m», «50m» → «30 m». */
function normalizeMeters(raw) {
	const m = raw.match(/(\d+(?:[.,]\d+)?)\s*(?:m\b|metros?)/i);
	return m ? `${num(m[1])} m` : null;
}
/** «Grau 2», «EN50131 Grau 3» → «Grau 2». */
function normalizeGrade(raw) {
	const m = raw.match(/grau\s*(\d)/i) || raw.match(/^\s*(\d)\s*$/);
	return m ? `Grau ${m[1]}` : null;
}
/** «16 canais», «8 Canais», «16» → «16 canais». */
function normalizeChannels(raw) {
	const m = raw.match(/^\s*(\d+)\b/) || raw.match(/(\d+)\s*canais/i);
	if (!m) return null;
	const n = Number(m[1]);
	return n === 1 ? "1 canal" : `${n} canais`;
}
/** Número de portas («24 x 10/100/1000 Mbps» → «24 portas»). */
function normalizePorts(raw) {
	const m = raw.match(/^\s*(\d+)\s*(?:x|×|portas?)\b/i);
	return m ? `${Number(m[1])} portas` : null;
}
/** Ligação sem fios / rede: «Wi-Fi 2.4GHz / 4G LTE» → «Wi-Fi + 4G». */
function normalizeConnectivity(raw) {
	const s = raw.toLowerCase();
	if (/n[ãa]o disp/.test(s)) return null;
	const parts = [];
	if (/wi-?\s?fi|wlan|802\.11/.test(s)) parts.push("Wi-Fi");
	if (/\b(4g|lte|5g)\b/.test(s)) parts.push(/\b5g\b/.test(s) ? "5G" : "4G");
	if (/\bpoe\b/.test(s)) parts.push("PoE");
	if (/zigbee/.test(s)) parts.push("Zigbee");
	if (/jeweller/.test(s)) parts.push("Jeweller");
	if (!parts.length && /\b(rj45|ethernet|lan|cabo)\b/.test(s)) parts.push("Cabo de rede");
	return parts.length ? parts.join(" + ") : null;
}
/** «Calha DIN (DIN-rail)», «Rack 19" (1U)», «Parede / Embutir» → «Calha DIN», «Rack», «Parede». */
function normalizeMounting(raw) {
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
var COLOR_FIX = {
	preta: "Preto",
	branca: "Branco",
	cinza: "Cinzento",
	cinzenta: "Cinzento",
	black: "Preto",
	white: "Branco"
};
/** «Branco (RAL9003)», «Preto (BLK)», «Preta» → «Branco», «Preto». */
function normalizeColor(raw) {
	const base = raw.replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+/g, " ").trim();
	if (!base || base.length > 24) return null;
	return COLOR_FIX[base.toLowerCase()] || base;
}
/** «MicroSD até 512GB (não incluído)» → «MicroSD até 512 GB»; «Não dispõe» mantém-se. */
function normalizeMicroSd(raw) {
	if (/n[ãa]o disp/i.test(raw)) return "Sem cartão";
	const m = raw.match(/(\d+)\s*(gb|tb)/i);
	if (!m || !/sd/i.test(raw)) return null;
	let amount = Number(m[1]);
	let unit = m[2].toUpperCase();
	if (unit === "GB" && amount >= 1024 && amount % 1024 === 0) {
		amount = amount / 1024;
		unit = "TB";
	}
	return `MicroSD até ${amount} ${unit}`;
}
/** Número em texto pt/en: «1.200» (milhares) → 1200, «7,2» → 7.2, «0.9» → 0.9. */
function parseAmount(s) {
	if (/^\d{1,3}(?:\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, ""));
	return Number(s.replace(",", "."));
}
function fmt(n) {
	return String(Math.round(n * 1e3) / 1e3);
}
/** «Interior / Exterior», «Exterior e Interior», «Interno», «EXTERIOR» → «Interior e exterior», «Interior», «Exterior». */
function normalizeIndoorOutdoor(raw) {
	const s = raw.toLowerCase();
	const inside = /interio|intern|indoor/.test(s);
	const outside = /exterio|extern|outdoor/.test(s);
	if (inside && outside) return "Interior e exterior";
	if (inside) return "Interior";
	if (outside) return "Exterior";
	return null;
}
/** «256 GB», «1TB», «2 TB HDD» → «256 GB», «1 TB» (só armazenamento; mAh, módulos e utilizadores ficam de fora). */
function normalizeStorageCapacity(raw) {
	const m = raw.match(/(\d+(?:[.,]\d+)?)\s*(gb|tb)\b/i);
	if (!m) return null;
	return `${fmt(parseAmount(m[1]))} ${m[2].toUpperCase()}`;
}
/** Ordem de capacidades de armazenamento (GB), para «1 TB» vir depois de «512 GB». */
function storageCapacityOrder(label) {
	const m = label.match(/(\d+(?:\.\d+)?)\s*(GB|TB)/i);
	if (!m) return Number.MAX_SAFE_INTEGER;
	return Number(m[1]) * (m[2].toUpperCase() === "TB" ? 1024 : 1);
}
/** «7.2 Ah», «1200 mAh», «12Ah» → «7.2 Ah», «1.2 Ah», «12 Ah». Intervalos («5.001mAh até…») ficam de fora. */
function normalizeBatteryCapacity(raw) {
	if (/(^|\s)(at[ée]|entre|menor|maior|inferior|superior)(\s|$)/i.test(raw)) return null;
	const m = raw.match(/(\d+(?:[.,]\d+)*)\s*(m?)ah\b/i);
	if (!m) return null;
	const n = parseAmount(m[1]) / (m[2] ? 1e3 : 1);
	return Number.isFinite(n) && n > 0 ? `${fmt(n)} Ah` : null;
}
/** Capacidade de energia (estações e baterias grandes): só valores em Wh/kWh, tal como vêm. */
function normalizeEnergyCapacity(raw) {
	return /\d\s*k?wh\b/i.test(raw) && raw.length <= 32 ? raw : null;
}
/**
* Potência em watts: «60 W», «3000VA / 2700W», «De 1000 a 2000W», «1,5 kW» → «60 W», «2700 W»,
* «1000–2000 W», «1500 W». Gamas abertas («Até 20W», «Mais de 120W») e mW ficam de fora.
*/
function normalizePower(raw) {
	if (/^\s*(at[ée]|menos|mais|inferior|superior|acima)(\s|$)/i.test(raw)) return null;
	const range = raw.match(/(\d+(?:[.,]\d+)?)\s*(k?)(w?)\s*(?:a|at[ée]|-|–)\s*(\d+(?:[.,]\d+)?)\s*(k?)w\b/i);
	if (range) {
		const loKilo = range[2] || !range[3] && range[5];
		const lo = parseAmount(range[1]) * (loKilo ? 1e3 : 1);
		const hi = parseAmount(range[4]) * (range[5] ? 1e3 : 1);
		if (lo < hi) return `${fmt(lo)}–${fmt(hi)} W`;
	}
	const all = [...raw.matchAll(/(\d+(?:[.,]\d+)?)\s*(k?)w\b/gi)];
	const last = all[all.length - 1];
	if (!last) return null;
	const n = parseAmount(last[1]) * (last[2] ? 1e3 : 1);
	return n > 0 ? `${fmt(n)} W` : null;
}
/** Tensão em volts: «12 V DC», «DC 12V», «220/230/240 V», «200~240 Vac» → «12 V», «220–240 V». */
function normalizeVoltage(raw) {
	const group = raw.replace(/(\d),(\d)/g, "$1.$2").match(/(?:\d+(?:\.\d+)?\s*v?\s*(?:\/|~|-|–|\ba\b|\bou\b)\s*)*\d+(?:\.\d+)?\s*v(?:ac|dc|cc|ca)?\b/i);
	if (!group) return null;
	const values = (group[0].match(/\d+(?:\.\d+)?/g) || []).map(Number).filter((n) => Number.isFinite(n) && n > 0 && n <= 1e3);
	if (!values.length) return null;
	const lo = Math.min(...values);
	const hi = Math.max(...values);
	return lo === hi ? `${fmt(lo)} V` : `${fmt(lo)}–${fmt(hi)} V`;
}
/** Comprimento em metros: «305 metros», «0,5 m», «50 cm», «2 km» → «305 m», «0.5 m», «0.5 m», «2000 m». */
function normalizeLength(raw) {
	const m = raw.match(/(\d+(?:[.,]\d+)?)\s*(km|cm|m\b|metros?)/i);
	if (!m) return null;
	const unit = m[2].toLowerCase();
	const n = parseAmount(m[1]) * (unit === "km" ? 1e3 : unit === "cm" ? .01 : 1);
	return n > 0 ? `${fmt(n)} m` : null;
}
/** Alcance com intervalo: «6 a 15 metros», «3 m a 12 m», «Até 12 metros» → «6–15 m», «3–12 m», «12 m». */
function normalizeMetersRange(raw) {
	const r = raw.match(/(\d+(?:[.,]\d+)?)\s*(?:m|metros?)?\s*(?:a|-|–|~)\s*(\d+(?:[.,]\d+)?)\s*(?:m\b|metros?)/i);
	if (r) return `${num(r[1])}–${num(r[2])} m`;
	return normalizeMeters(raw);
}
/** Tamanho do ecrã: «7"», «65 polegadas», «10.1" IPS» → «7 polegadas», «65 polegadas», «10.1 polegadas». */
function normalizeScreenSize(raw) {
	const m = raw.match(/(\d+(?:[.,]\d+)?)\s*(?:"|''|”|″|polegadas|pol\b|inch)/i);
	if (!m) return null;
	const n = parseAmount(m[1]);
	return n > 0 && n < 120 ? `${fmt(n)} polegadas` : null;
}
/** Número de cartões/utilizadores: «3.000 (MF 13.56 MHz)», «Até 1.000 cartões» → «3000 cartões». */
function normalizeCardCount(raw) {
	const m = raw.match(/(\d{1,3}(?:\.\d{3})+|\d+)/);
	if (!m) return null;
	const n = parseAmount(m[1]);
	return n >= 10 ? `${n} cartões` : null;
}
/** Velocidade de rede: «10/100/1000 Mbps», «Gigabit», «1.25 Gbps», «Até 10 Gbps» → «1 Gbps», «10 Gbps». Wi-Fi fica de fora. */
function normalizeNetworkSpeed(raw) {
	const s = raw.toLowerCase().replace(/,/g, ".");
	let best = 0;
	for (const m of s.matchAll(/(\d+(?:\.\d+)?)\s*(g|m)b(?:ps|\/s|it)?\b/g)) {
		const v = Number(m[1]) * (m[2] === "g" ? 1e3 : 1);
		if (v > best) best = v;
	}
	for (const m of s.matchAll(/\b10\/100(\/1000)?\b/g)) best = Math.max(best, m[1] ? 1e3 : 100);
	if (/gigabit/.test(s)) best = Math.max(best, 1e3);
	for (const [v, label] of [
		[100, "100 Mbps"],
		[1e3, "1 Gbps"],
		[1250, "1 Gbps"],
		[2500, "2.5 Gbps"],
		[1e4, "10 Gbps"],
		[25e3, "25 Gbps"],
		[4e4, "40 Gbps"],
		[1e5, "100 Gbps"]
	]) if (best === v) return label;
	return null;
}
/** «Monomodo G.657.A2», «Multimodo OM4», «SMF» → «Monomodo», «Multimodo». */
function normalizeFiberType(raw) {
	const s = raw.toLowerCase();
	if (/monomodo|single|\bsmf\b|\bos[12]\b|9\/125/.test(s)) return "Monomodo";
	if (/multimodo|multi|\bmmf\b|\bom[1-5]\b|50\/125|62[.,]5/.test(s)) return "Multimodo";
	return null;
}
/** «RJ45 Niquelado», «Duplex LC», «RP-SMA Macho», «M12 (4 pinos)» → «RJ45», «LC», «RP-SMA», «M12». */
function normalizeConnector(raw) {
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
function normalizeShielding(raw) {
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
function normalizeCableCategory(raw) {
	const s = raw.trim();
	const m = s.match(/\bcat(?:egoria)?\.?\s*(5e|6a|6|7a|7|8)\b/i) || s.match(/^(5e|6a|6|7a|7|8)$/i);
	return m ? `Cat ${m[1].toUpperCase()}` : null;
}
/** «8 Ω», «50 ohms», «75 Ohms (típico)», «100 ± 15 ohms» → «8 Ω», «50 Ω», «75 Ω», «100 Ω». */
function normalizeImpedance(raw) {
	const m = raw.match(/(\d+(?:[.,]\d+)?)\s*(?:±\s*\d+\s*)?(?:Ω|ohms?\b)/i);
	return m ? `${num(m[1])} Ω` : null;
}
/** Frequência de rádio: «868 MHz Jeweller», «2.4 GHz e 5 GHz», «125 kHz» → «868 MHz», «2.4 GHz + 5 GHz», «125 kHz». Rede elétrica (50/60 Hz) fica de fora. */
function normalizeRadioFrequency(raw) {
	const s = raw.replace(/,/g, ".");
	const found = [];
	for (const m of s.matchAll(/(\d+(?:\.\d+)?)\s*(k|m|g)hz\b/gi)) {
		const unit = m[2].toLowerCase();
		let n = Number(m[1]);
		if (unit === "m" && n >= 860 && n <= 870) n = 868;
		const label = `${fmt(n)} ${unit === "k" ? "kHz" : unit === "m" ? "MHz" : "GHz"}`;
		if (!found.includes(label)) found.push(label);
		if (found.length === 2) break;
	}
	return found.length ? found.join(" + ") : null;
}
/** Tipo de bateria: «LiFePO4 (Lítio Ferro Fosfato)», «Polímero de Lítio», «VRLA AGM chumbo» → «LiFePO4», «Polímero de lítio», «Chumbo-ácido». */
function normalizeBatteryType(raw) {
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
function normalizePowerSupply(raw) {
	const s = raw.toLowerCase().replace(/,/g, ".");
	const parts = [];
	if (/\b5\s*v\b|\busb\b/.test(s)) parts.push("5 V / USB");
	if (/\b12\s*v/.test(s) || /\bdc\s*12/.test(s)) parts.push("12 V");
	if (/\b24\s*v/.test(s) || /\bdc\s*24/.test(s)) parts.push("24 V");
	if (/\b(100|110|200|220|230|240)\s*(v|~|-|–)/.test(s) || /\b(ac|vac)\s*(100|110|220|230)/.test(s)) parts.push("230 V (rede)");
	if (/\bpoe\b/.test(s)) parts.push("PoE");
	if (/\bpilhas?\b|\baa\b|\baaa\b|cr123|cr2032/.test(s)) parts.push("Pilhas");
	else if (/bateria/.test(s)) parts.push("Bateria");
	if (/solar/.test(s)) parts.push("Solar");
	return parts.length && parts.length <= 3 ? parts.join(" + ") : null;
}
/** Material: «Liga de alumínio», «Metal e Plástico», «ABS», «Aço inoxidável» → «Alumínio», «Metal e plástico», «Plástico», «Aço inoxidável». */
function normalizeMaterial(raw) {
	const s = raw.toLowerCase();
	const metal = /metal|alum[ií]nio|a[çc]o\b|inox|zinco|ferro|lat[ãa]o|zamak/.test(s);
	const plastic = /pl[áa]stic|\babs\b|policarbonato|\bpc\b|pvc|nylon|poliamida|polipropileno/.test(s);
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
function normalizeDetection(raw) {
	const s = raw.toLowerCase();
	const parts = [];
	if (/fumo|fotoel|[óo]tico de fumo/.test(s)) parts.push("Fumo");
	if (/temperatura|calor|termovelo|termost[áa]tic/.test(s)) parts.push("Calor");
	if (/\bco\b|mon[óo]xido/.test(s)) parts.push("CO");
	if (/\bg[áa]s\b|metano|propano/.test(s)) parts.push("Gás");
	if (/inunda|fuga de [áa]gua|[áa]gua/.test(s)) parts.push("Inundação");
	if (/\bpir\b|movimento|infravermelho passivo|micro-?ondas/.test(s)) parts.push("Movimento");
	if (/magn[ée]t|reed|abertura/.test(s)) parts.push("Abertura");
	if (/vidro|quebra/.test(s)) parts.push("Quebra de vidro");
	if (/vibra|choque|inclina/.test(s)) parts.push("Vibração");
	return parts.length ? parts.join(" + ") : null;
}
/** Interface de discos e memórias: «SATA 6 Gb/s», «NVMe PCIe 4.0», «USB 3.2» → «SATA», «NVMe», «USB». */
function normalizeStorageInterface(raw) {
	const s = raw.toLowerCase();
	if (/nvme|pcie/.test(s)) return "NVMe";
	if (/\bsas\b/.test(s)) return "SAS";
	if (/sata/.test(s)) return "SATA";
	if (/^usb|usb\s*[23]/.test(s)) return "USB";
	return null;
}
/** Formato de discos e cartões: «3.5"», «2,5 polegadas», «M.2 2280», «microSDXC» → «3,5"», «2,5"», «M.2», «microSD». */
function normalizeStorageFormat(raw) {
	const s = raw.toLowerCase();
	if (/m\.2/.test(s)) return "M.2";
	if (/micro\s*sd/.test(s)) return "microSD";
	if (/\bsd(hc|xc)?\b/.test(s)) return "SD";
	if (/\b3[.,]5\s*("|''|”|pol)/.test(s)) return "3,5\"";
	if (/\b2[.,]5\s*("|''|”|pol)/.test(s)) return "2,5\"";
	return null;
}
/** Portas PoE: «8 x 10/100 Mbps», «16 portas (máx. 200 W)», «4 Portas PoE+» → «8 portas». */
function normalizePoePorts(raw) {
	const m = raw.match(/^\s*(\d+)\s*(?:x|×|portas?)/i);
	return m ? `${Number(m[1])} portas` : null;
}
/** Débito de firewall/rede em Gbps: «400 Mbps», «6.5 Gbps» → «0.4 Gbps», «6.5 Gbps». */
function normalizeThroughput(raw) {
	const m = raw.replace(/,/g, ".").match(/(\d+(?:\.\d+)?)\s*(g|m)bps/i);
	if (!m) return null;
	const n = Number(m[1]) / (m[2].toLowerCase() === "m" ? 1e3 : 1);
	return n > 0 ? `${fmt(n)} Gbps` : null;
}
/** Volume em litros: «0.5 Litros», «1 L», «0,75 litros» → «0.5 L», «1 L», «0.75 L». */
function normalizeLiters(raw) {
	const m = raw.match(/(\d+(?:[.,]\d+)?)\s*(?:l|litros?)\b/i);
	if (!m) return null;
	const n = parseAmount(m[1]);
	return n > 0 ? `${fmt(n)} L` : null;
}
/** Só aceita o valor se for curto e sem números soltos de texto livre (para listas fechadas). */
function shortText(raw) {
	return raw.length <= 32 ? raw : null;
}
var STORE_ATTRIBUTES = [
	{
		id: "tipo",
		label: "Tipo",
		sources: [
			"specs:tipo",
			"specs:dispositivo",
			"specs:producto",
			"Tipo",
			"Tipo de Dispositivo"
		],
		normalize: shortText
	},
	{
		id: "detecao",
		label: "Deteta",
		sources: [
			"specs:deteccion-de-incendio",
			"Tipo de Sensor",
			"Tipo de Deteção",
			"Deteção"
		],
		normalize: normalizeDetection
	},
	{
		id: "resolucao",
		label: "Resolução",
		sources: [
			"specs:resolucion-maxima",
			"specs:camara",
			"Resolução Máxima",
			"Resolução"
		],
		normalize: normalizeResolution,
		numeric: {
			unit: "MP",
			step: 1
		},
		defaultMode: "range"
	},
	{
		id: "uso",
		label: "Interior / exterior",
		sources: [
			"specs:uso",
			"Utilização",
			"Uso",
			"Ambiente de Uso",
			"Aplicação"
		],
		normalize: normalizeIndoorOutdoor
	},
	{
		id: "lente",
		label: "Lente",
		sources: ["specs:lente", "Lente"],
		normalize: normalizeLens,
		numeric: {
			unit: "mm",
			step: .1
		},
		defaultMode: "range"
	},
	{
		id: "iluminacao",
		label: "Visão noturna",
		sources: ["specs:tipo-iluminacion", "specs:tipo-de-iluminacion"],
		normalize: shortText
	},
	{
		id: "alcance",
		label: "Alcance noturno",
		sources: [
			"specs:alcance-iluminacion",
			"specs:alcance-de-iluminacion",
			"Alcance Infravermelho",
			"Visão Noturna"
		],
		normalize: normalizeMeters,
		numeric: {
			unit: "m",
			step: 1
		},
		defaultMode: "range"
	},
	{
		id: "alcance_detecao",
		label: "Alcance de deteção",
		sources: [
			"Alcance de Deteção",
			"Alcance de Detecção",
			"Distância de Deteção"
		],
		normalize: normalizeMetersRange,
		numeric: {
			unit: "m",
			step: 1
		},
		defaultMode: "range"
	},
	{
		id: "protecao",
		label: "Proteção à água e pó",
		sources: [
			"specs:proteccion-ip",
			"specs:proteccion",
			"Grau de Proteção",
			"Proteção"
		],
		normalize: normalizeIp
	},
	{
		id: "ligacao",
		label: "Ligação",
		sources: [
			"specs:comunicacion",
			"specs:comunicacion-principal",
			"Conectividade",
			"Conetividade",
			"Comunicação"
		],
		normalize: normalizeConnectivity
	},
	{
		id: "frequencia",
		label: "Frequência rádio",
		sources: [
			"Frequência",
			"Frequência de Rádio",
			"Frequência RFID"
		],
		normalize: normalizeRadioFrequency
	},
	{
		id: "alimentacao",
		label: "Alimentação",
		sources: ["specs:alimentacion", "Alimentação"],
		normalize: normalizePowerSupply
	},
	{
		id: "poe",
		label: "PoE",
		sources: ["specs:poe"],
		normalize: shortText
	},
	{
		id: "canais",
		label: "Canais",
		sources: [
			"specs:canales",
			"Canais IP",
			"Canais"
		],
		normalize: normalizeChannels,
		numeric: {
			unit: "canais",
			step: 1
		}
	},
	{
		id: "portas",
		label: "Portas de rede",
		sources: ["Portas RJ45", "Portas Ethernet"],
		normalize: normalizePorts,
		numeric: {
			unit: "portas",
			step: 1
		}
	},
	{
		id: "portas_poe",
		label: "Portas PoE",
		sources: ["Portas PoE"],
		normalize: normalizePoePorts,
		numeric: {
			unit: "portas",
			step: 1
		}
	},
	{
		id: "orcamento_poe",
		label: "Potência PoE total",
		sources: [
			"Orçamento PoE",
			"Potência PoE Total",
			"Potência PoE"
		],
		normalize: normalizePower,
		numeric: {
			unit: "W",
			step: 1
		},
		defaultMode: "range"
	},
	{
		id: "velocidade",
		label: "Velocidade de rede",
		sources: [
			"Velocidade",
			"Velocidade de Transmissão",
			"Taxa de Transferência"
		],
		normalize: normalizeNetworkSpeed
	},
	{
		id: "fibra",
		label: "Tipo de fibra",
		sources: ["Tipo de Fibra", "Modo de Fibra"],
		normalize: normalizeFiberType
	},
	{
		id: "armazenamento",
		label: "Cartão de memória",
		sources: ["specs:almacenamiento_interno", "Armazenamento"],
		normalize: normalizeMicroSd
	},
	{
		id: "capacidade_armazenamento",
		label: "Capacidade",
		sources: [
			"Capacidade",
			"Capacidade de Armazenamento",
			"specs:capacidad"
		],
		normalize: normalizeStorageCapacity,
		sortValue: storageCapacityOrder
	},
	{
		id: "interface_armazenamento",
		label: "Interface",
		sources: ["Interface"],
		normalize: normalizeStorageInterface
	},
	{
		id: "formato_armazenamento",
		label: "Formato",
		sources: ["Formato", "Fator de Forma"],
		normalize: normalizeStorageFormat
	},
	{
		id: "grau",
		label: "Grau de segurança",
		sources: [
			"specs:grado",
			"Grau",
			"Grau de Segurança",
			"Certificação"
		],
		normalize: normalizeGrade
	},
	{
		id: "gama",
		label: "Gama",
		sources: ["specs:gama", "Gama"],
		normalize: shortText
	},
	{
		id: "hub",
		label: "Precisa de hub",
		sources: ["specs:requiere-gateway-hub"],
		normalize: shortText
	},
	{
		id: "tecnologia",
		label: "Tecnologia",
		sources: ["specs:tecnologia"],
		normalize: shortText
	},
	{
		id: "rfid",
		label: "Cartões compatíveis",
		sources: ["specs:tecnologia-rfid"],
		normalize: shortText
	},
	{
		id: "cartoes",
		label: "Capacidade de cartões",
		sources: ["Capacidade de Cartões", "Capacidade de Utilizadores"],
		normalize: normalizeCardCount,
		numeric: {
			unit: "cartões",
			step: 1
		},
		defaultMode: "range"
	},
	{
		id: "acesso",
		label: "Modo de acesso",
		sources: ["specs:modos-de-acceso"],
		normalize: shortText
	},
	{
		id: "ecra",
		label: "Ecrã",
		sources: ["specs:monitor"],
		normalize: shortText
	},
	{
		id: "tamanho_ecra",
		label: "Tamanho do ecrã",
		sources: [
			"Tamanho do Ecrã",
			"Ecrã",
			"specs:pantalla",
			"Tamanho"
		],
		normalize: normalizeScreenSize,
		numeric: {
			unit: "polegadas",
			step: .1
		},
		defaultMode: "range"
	},
	{
		id: "montagem",
		label: "Montagem",
		sources: [
			"specs:montaje",
			"Montagem",
			"Formato",
			"specs:instalacion"
		],
		normalize: normalizeMounting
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
			"Bateria"
		],
		normalize: normalizeBatteryCapacity,
		numeric: {
			unit: "Ah",
			step: .1
		},
		defaultMode: "range"
	},
	{
		id: "tipo_bateria",
		label: "Tipo de bateria",
		sources: ["Tipo de Bateria", "Química"],
		normalize: normalizeBatteryType
	},
	{
		id: "capacidade",
		label: "Capacidade de energia",
		sources: ["specs:capacidad", "Capacidade"],
		normalize: normalizeEnergyCapacity
	},
	{
		id: "potencia",
		label: "Potência",
		sources: [
			"Potência Nominal",
			"Potência",
			"Potência Máxima",
			"specs:potencia"
		],
		normalize: normalizePower,
		numeric: {
			unit: "W",
			step: 1
		},
		defaultMode: "range"
	},
	{
		id: "tensao",
		label: "Tensão",
		sources: [
			"Tensão de Saída",
			"specs:tension-salida",
			"Tensão Nominal",
			"Tensão"
		],
		normalize: normalizeVoltage,
		numeric: {
			unit: "V",
			step: .1
		},
		defaultMode: "range"
	},
	{
		id: "impedancia",
		label: "Impedância",
		sources: ["Impedância"],
		normalize: normalizeImpedance
	},
	{
		id: "comprimento",
		label: "Comprimento",
		sources: [
			"Comprimento",
			"specs:longitud",
			"Comprimento do Cabo"
		],
		normalize: normalizeLength,
		numeric: {
			unit: "m",
			step: .1
		},
		defaultMode: "range"
	},
	{
		id: "categoria_cabo",
		label: "Categoria do cabo",
		sources: [
			"specs:categoria-velocidad",
			"Categoria",
			"Tipo de Cabo"
		],
		normalize: normalizeCableCategory
	},
	{
		id: "blindagem",
		label: "Blindagem",
		sources: ["Blindagem", "Tipo de Cabo"],
		normalize: normalizeShielding
	},
	{
		id: "conector",
		label: "Conector",
		sources: [
			"Conector",
			"Conectores",
			"Tipo de Conector"
		],
		normalize: normalizeConnector
	},
	{
		id: "debito_firewall",
		label: "Débito de firewall",
		sources: [
			"Throughput Firewall",
			"Débito Firewall",
			"Throughput"
		],
		normalize: normalizeThroughput,
		numeric: {
			unit: "Gbps",
			step: .1
		},
		defaultMode: "range"
	},
	{
		id: "volume",
		label: "Capacidade (litros)",
		sources: [
			"Capacidade do tanque",
			"Volume",
			"Capacidade"
		],
		normalize: normalizeLiters,
		numeric: {
			unit: "L",
			step: .1
		},
		defaultMode: "range"
	},
	{
		id: "material",
		label: "Material",
		sources: [
			"Material",
			"Material da Caixa",
			"Materiais"
		],
		normalize: normalizeMaterial
	},
	{
		id: "cor",
		label: "Cor",
		sources: ["specs:color", "Cor"],
		normalize: normalizeColor
	}
];
new Map(STORE_ATTRIBUTES.map((a) => [a.id, a]));
/**
* Normaliza a escolha guardada pela loja: só ids conhecidos e tipos válidos,
* e «range» só em características numéricas. Guarda-se só o que difere do padrão.
*/
function parseAttributeFilterModes(raw) {
	const out = {};
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
	const obj = raw;
	for (const attr of STORE_ATTRIBUTES) {
		const v = obj[attr.id];
		if (v !== "list" && v !== "range" && v !== "hidden") continue;
		if (v === "range" && !attr.numeric) continue;
		if (v === (attr.defaultMode ?? "list")) continue;
		out[attr.id] = v;
	}
	return out;
}
function oneLine(value) {
	return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}
function parseStoreHomeTitle(raw) {
	return oneLine(raw).slice(0, 70).trim();
}
/**
* Tema claro/escuro da loja online, por loja (store_settings.product_page_config.store_theme).
*
* Independente do tema da área CRM: o CRM guarda a escolha do utilizador no next-themes
* (localStorage «theme»); a loja nunca lê nem escreve essa chave. Enquanto uma página
* /store/:slug/* está aberta, a classe do <html> segue o tema da loja e, ao sair, volta
* ao tema do CRM.
*
* Por omissão a loja é clara e o visitante não escolhe — é o aspeto que todas as lojas
* já tinham para visitantes sem sessão no CRM.
*/
var DEFAULT_STORE_THEME = {
	default_mode: "light",
	visitor_toggle: false
};
function isStoreThemeMode(v) {
	return v === "light" || v === "dark";
}
function parseStoreThemeConfig(raw) {
	const obj = raw && typeof raw === "object" ? raw : {};
	return {
		default_mode: isStoreThemeMode(obj["default_mode"]) ? obj["default_mode"] : DEFAULT_STORE_THEME.default_mode,
		visitor_toggle: typeof obj["visitor_toggle"] === "boolean" ? obj["visitor_toggle"] : DEFAULT_STORE_THEME.visitor_toggle
	};
}
/** Escolha do visitante, por loja (workspace). Nunca a chave «theme» do CRM. */
function storeThemeVisitorKey(workspaceId) {
	return `fastcrm_store_theme:${workspaceId}`;
}
/** Último tema mostrado nesta loja, só para evitar um piscar antes de as definições chegarem. */
function storeThemeCacheKey(workspaceId) {
	return `fastcrm_store_theme_default:${workspaceId}`;
}
function readVisitorStoreTheme(workspaceId) {
	if (!workspaceId) return null;
	const v = safeStorageGet("local", storeThemeVisitorKey(workspaceId));
	return isStoreThemeMode(v) ? v : null;
}
function writeVisitorStoreTheme(workspaceId, mode) {
	if (!workspaceId) return;
	safeStorageSet("local", storeThemeVisitorKey(workspaceId), mode);
}
function readCachedStoreDefault(workspaceId) {
	if (!workspaceId) return null;
	const v = safeStorageGet("local", storeThemeCacheKey(workspaceId));
	return isStoreThemeMode(v) ? v : null;
}
function writeCachedStoreDefault(workspaceId, mode) {
	if (!workspaceId) return;
	safeStorageSet("local", storeThemeCacheKey(workspaceId), mode);
}
/**
* Tema efetivo: a escolha do visitante só conta se a loja deixar escolher;
* caso contrário, o tema predefinido da loja.
*/
function resolveStoreTheme(config, visitorChoice) {
	if (config.visitor_toggle && visitorChoice) return visitorChoice;
	return config.default_mode;
}
/** Aplica o tema da loja ao elemento raiz (classe + color-scheme + data-store-theme). */
function applyStoreThemeToRoot(root, mode) {
	const other = mode === "dark" ? "light" : "dark";
	if (root.classList.contains(other)) root.classList.remove(other);
	if (!root.classList.contains(mode)) root.classList.add(mode);
	if (root.style.colorScheme !== mode) root.style.colorScheme = mode;
	if (root.getAttribute("data-store-theme") !== mode) root.setAttribute("data-store-theme", mode);
}
/** Repõe o tema do CRM ao sair da loja. */
function restoreCrmThemeOnRoot(root, crmMode) {
	root.removeAttribute("data-store-theme");
	root.classList.remove("light", "dark");
	root.classList.add(crmMode);
	root.style.colorScheme = crmMode;
}
function rootHasStoreTheme(root, mode) {
	const other = mode === "dark" ? "light" : "dark";
	return root.classList.contains(mode) && !root.classList.contains(other) && root.getAttribute("data-store-theme") === mode;
}
var DEFAULT_WHATSAPP_BUTTON = {
	enabled: false,
	phone: "",
	message: "Olá! Gostava de receber mais informações.",
	position: "right",
	show_advisor: true
};
function parseWhatsAppButtonConfig(raw) {
	const obj = raw && typeof raw === "object" ? raw : {};
	const phone = typeof obj["phone"] === "string" ? obj["phone"].replace(/[^\d+]/g, "") : "";
	return {
		enabled: obj["enabled"] === true,
		phone: /^\+\d{8,15}$/.test(phone) ? phone : "",
		message: typeof obj["message"] === "string" ? obj["message"].trim().slice(0, 300) : DEFAULT_WHATSAPP_BUTTON.message,
		position: obj["position"] === "left" ? "left" : "right",
		show_advisor: obj["show_advisor"] !== false
	};
}
/** Ligação wa.me com a mensagem da loja e, na ficha, o produto e o endereço da página. */
function whatsAppButtonUrl(config, product, pageUrl) {
	if (!config.enabled || !config.phone) return null;
	const productText = product ? [`Produto: ${product.name}${product.sku ? ` (ref. ${product.sku})` : ""}`, pageUrl].filter(Boolean).join("\n") : "";
	const text = [config.message, productText].filter(Boolean).join("\n\n");
	return `https://wa.me/${config.phone.slice(1)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
/**
* Configuração da ficha de produto pública (guardada em store_settings.product_page_config).
* Fonte única de verdade partilhada entre backoffice e loja pública.
*
* Tudo aqui é por loja (uma linha de store_settings por workspace): nenhum valor de uma loja
* concreta (prazo, código de desconto, bundles) pode ficar fixo no código.
*/
var EXIT_POPUP_LIMITS = {
	delayMin: 3,
	delayMax: 120,
	frequencyMax: 90,
	headlineMax: 80,
	messageMax: 240,
	codeMax: 40
};
var DEFAULT_EXIT_POPUP = {
	enabled: false,
	trigger: "exit_intent",
	delay_seconds: 15,
	pages: "home",
	headline: "Antes de sair",
	message: "",
	discount_code: "",
	frequency_days: 0
};
var DEFAULT_PRODUCT_PAGE_CONFIG = {
	trust_enabled: true,
	trust_delivery: true,
	trust_free_shipping: true,
	trust_returns: true,
	trust_secure_payment: true,
	trust_support: true,
	trust_returns_text: "14 dias para devolver (direito de livre resolução)",
	trust_support_text: "Respondemos a todas as questões",
	decision_nudge_enabled: true,
	sections_enabled: true,
	bundles_enabled: true,
	cheaper_alternatives_enabled: true,
	qa_enabled: true,
	qa_allow_questions: true,
	purchase_modes_enabled: true,
	seller_contact_enabled: true,
	exit_popup: DEFAULT_EXIT_POPUP,
	availability_default: null,
	lead_times: {},
	store_theme: DEFAULT_STORE_THEME,
	quote_above_amount: null,
	attribute_filter_modes: {},
	whatsapp_button: DEFAULT_WHATSAPP_BUTTON,
	favicon_url: "",
	seo_home_title: ""
};
function clampInt(v, min, max, fallback) {
	const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
	if (!Number.isFinite(n)) return fallback;
	return Math.min(max, Math.max(min, Math.round(n)));
}
function cleanText(v, max, fallback) {
	if (typeof v !== "string") return fallback;
	return v.replace(/\s+/g, " ").trim().slice(0, max);
}
/** Normaliza o pop-up. Aceita o campo antigo exit_popup_enabled (PR 94) como «ligado». */
function parseExitPopupConfig(raw, legacyEnabled) {
	const obj = raw && typeof raw === "object" ? raw : {};
	const d = DEFAULT_EXIT_POPUP;
	return {
		enabled: typeof obj["enabled"] === "boolean" ? obj["enabled"] : typeof legacyEnabled === "boolean" ? legacyEnabled : d.enabled,
		trigger: obj["trigger"] === "delay" ? "delay" : "exit_intent",
		delay_seconds: clampInt(obj["delay_seconds"], EXIT_POPUP_LIMITS.delayMin, EXIT_POPUP_LIMITS.delayMax, d.delay_seconds),
		pages: obj["pages"] === "home_and_products" ? "home_and_products" : "home",
		headline: cleanText(obj["headline"], EXIT_POPUP_LIMITS.headlineMax, d.headline) || d.headline,
		message: cleanText(obj["message"], EXIT_POPUP_LIMITS.messageMax, d.message),
		discount_code: cleanText(obj["discount_code"], EXIT_POPUP_LIMITS.codeMax, "").toUpperCase().replace(/\s/g, ""),
		frequency_days: clampInt(obj["frequency_days"], 0, EXIT_POPUP_LIMITS.frequencyMax, d.frequency_days)
	};
}
/** Normaliza o estado predefinido para o formato guardado. */
function parseAvailabilityDefaultConfig(raw) {
	const parsed = parseStoreAvailability(raw);
	return parsed ? { mode: parsed.mode } : null;
}
/**
* Normaliza os prazos por estado. Compatibilidade: o prazo guardado junto do estado
* predefinido (availability_default.lead_time, PR 100) passa a ser o prazo desse estado.
*/
function parseLeadTimesConfig(raw, legacyDefault) {
	const obj = raw && typeof raw === "object" ? raw : {};
	const out = {};
	for (const m of STORE_LEAD_TIME_MODES) {
		const t = cleanLeadTime(obj[m]);
		if (t) out[m] = t;
	}
	const legacy = parseStoreAvailability(legacyDefault);
	if (legacy?.leadTime && (legacy.mode === "in_stock" || legacy.mode === "quick_delivery" || legacy.mode === "made_to_order") && !out[legacy.mode]) out[legacy.mode] = legacy.leadTime;
	return out;
}
/** Normaliza o JSON guardado, aplicando defaults a campos em falta. */
function parseProductPageConfig(raw) {
	const obj = raw && typeof raw === "object" ? raw : {};
	const bool = (key) => typeof obj[key] === "boolean" ? obj[key] : DEFAULT_PRODUCT_PAGE_CONFIG[key];
	const text = (key) => {
		const v = obj[key];
		return typeof v === "string" && v.trim().length > 0 ? v.trim() : DEFAULT_PRODUCT_PAGE_CONFIG[key];
	};
	return {
		trust_enabled: bool("trust_enabled"),
		trust_delivery: bool("trust_delivery"),
		trust_free_shipping: bool("trust_free_shipping"),
		trust_returns: bool("trust_returns"),
		trust_secure_payment: bool("trust_secure_payment"),
		trust_support: bool("trust_support"),
		trust_returns_text: text("trust_returns_text"),
		trust_support_text: text("trust_support_text"),
		decision_nudge_enabled: bool("decision_nudge_enabled"),
		sections_enabled: bool("sections_enabled"),
		bundles_enabled: bool("bundles_enabled"),
		cheaper_alternatives_enabled: bool("cheaper_alternatives_enabled"),
		qa_enabled: bool("qa_enabled"),
		qa_allow_questions: bool("qa_allow_questions"),
		purchase_modes_enabled: bool("purchase_modes_enabled"),
		seller_contact_enabled: bool("seller_contact_enabled"),
		exit_popup: parseExitPopupConfig(obj["exit_popup"], obj["exit_popup_enabled"]),
		availability_default: parseAvailabilityDefaultConfig(obj["availability_default"]),
		lead_times: parseLeadTimesConfig(obj["lead_times"], obj["availability_default"]),
		store_theme: parseStoreThemeConfig(obj["store_theme"]),
		quote_above_amount: parseQuoteAboveAmount(obj["quote_above_amount"]),
		attribute_filter_modes: parseAttributeFilterModes(obj["attribute_filter_modes"]),
		whatsapp_button: parseWhatsAppButtonConfig(obj["whatsapp_button"]),
		favicon_url: parseFaviconUrl(obj["favicon_url"]),
		seo_home_title: parseStoreHomeTitle(obj["seo_home_title"])
	};
}
var sb = supabase;
/** Lê a configuração da ficha de produto (funciona também na loja pública). */
function useProductPageConfig(workspaceId) {
	return useQuery({
		queryKey: ["product-page-config", workspaceId],
		enabled: !!workspaceId,
		staleTime: 3e5,
		queryFn: async () => {
			const { data, error } = await sb.from("public_store_settings").select("product_page_config").eq("workspace_id", workspaceId).maybeSingle();
			if (error) throw error;
			return parseProductPageConfig(data?.product_page_config);
		},
		placeholderData: DEFAULT_PRODUCT_PAGE_CONFIG
	});
}
/** Botão flutuante do WhatsApp da loja; só aparece se a loja o ligou e indicou um número. */
function StoreWhatsAppButton({ workspaceId, product }) {
	const { data } = useProductPageConfig(workspaceId);
	if (!data) return null;
	const config = data.whatsapp_button;
	const href = whatsAppButtonUrl(config, product, typeof window !== "undefined" ? window.location.origin + window.location.pathname : void 0);
	if (!href) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
		href,
		target: "_blank",
		rel: "noopener noreferrer",
		"aria-label": "Falar connosco no WhatsApp (abre noutra janela)",
		title: "Falar connosco no WhatsApp",
		"data-testid": "store-whatsapp-button",
		className: cn("fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:h-14 sm:w-14 print:hidden", config.position === "left" ? "left-3 sm:left-6 lg:bottom-6" : cn("right-3 sm:right-6", config.show_advisor ? "lg:bottom-24" : "lg:bottom-6")),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
			viewBox: "0 0 24 24",
			fill: "currentColor",
			"aria-hidden": "true",
			className: "h-7 w-7",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" })
		})
	});
}
var UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/**
* Resolves a URL parameter (UUID or custom slug) to a workspace_id.
* 
* Resolution order:
* 1. If the param looks like a UUID → use it directly
* 2. Otherwise → look up store_settings.store_slug
* 3. Fallback → look up workspaces.slug (newsletters table pattern)
*/
function useResolveStoreWorkspace(param) {
	const isUUID = param ? UUID_REGEX.test(param) : false;
	const { data, isLoading, error } = useQuery({
		queryKey: ["resolve-store-workspace", param],
		queryFn: async () => {
			if (!param) return null;
			if (UUID_REGEX.test(param)) return {
				workspaceId: param,
				slug: param
			};
			const { data: storeData, error: storeError } = await supabase.from("public_store_settings").select("workspace_id, store_slug").eq("store_slug", param).maybeSingle();
			if (!storeError && storeData) return {
				workspaceId: storeData.workspace_id,
				slug: storeData.store_slug || param
			};
			const { data: wsData } = await supabase.from("public_workspaces").select("id, slug").eq("slug", param).maybeSingle();
			if (wsData?.id) return {
				workspaceId: wsData.id,
				slug: wsData.slug || param
			};
			return null;
		},
		enabled: !!param,
		staleTime: 3e5
	});
	return {
		workspaceId: isUUID && param ? param : data?.workspaceId || "",
		slug: param || "",
		isLoading: isUUID ? false : isLoading,
		notFound: !isUUID && !isLoading && !data,
		error
	};
}
var StoreThemeContext = (0, import_react.createContext)(null);
var useIsoLayoutEffect = typeof window !== "undefined" ? import_react.useLayoutEffect : import_react.useEffect;
/**
* Aplica o tema da loja ao <html> enquanto a loja está aberta, sem chamar o setTheme do
* next-themes (que gravaria a escolha como tema do CRM). Diálogos e o carrinho lateral
* são renderizados fora da árvore (portais), por isso o tema tem de estar no <html>.
* Ao sair da loja, repõe o tema atual do CRM.
*/
function StoreThemeProvider({ workspaceId, config, configReady, children }) {
	const { resolvedTheme } = j();
	const crmModeRef = (0, import_react.useRef)("light");
	crmModeRef.current = resolvedTheme === "dark" ? "dark" : "light";
	const [visitorChoice, setVisitorChoice] = (0, import_react.useState)(() => readVisitorStoreTheme(workspaceId));
	(0, import_react.useEffect)(() => {
		setVisitorChoice(readVisitorStoreTheme(workspaceId));
	}, [workspaceId]);
	const mode = configReady ? resolveStoreTheme(config, visitorChoice) : readCachedStoreDefault(workspaceId) ?? DEFAULT_STORE_THEME.default_mode;
	(0, import_react.useEffect)(() => {
		if (configReady && workspaceId) writeCachedStoreDefault(workspaceId, mode);
	}, [
		configReady,
		workspaceId,
		mode
	]);
	useIsoLayoutEffect(() => {
		if (typeof document === "undefined") return;
		const root = document.documentElement;
		applyStoreThemeToRoot(root, mode);
		const observer = typeof MutationObserver !== "undefined" ? new MutationObserver(() => {
			if (!rootHasStoreTheme(root, mode)) applyStoreThemeToRoot(root, mode);
		}) : null;
		observer?.observe(root, {
			attributes: true,
			attributeFilter: [
				"class",
				"style",
				"data-store-theme"
			]
		});
		return () => observer?.disconnect();
	}, [mode]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (typeof document !== "undefined") restoreCrmThemeOnRoot(document.documentElement, crmModeRef.current);
		};
	}, []);
	const canToggle = configReady && config.visitor_toggle;
	const toggle = (0, import_react.useCallback)(() => {
		if (!canToggle) return;
		const next = mode === "dark" ? "light" : "dark";
		writeVisitorStoreTheme(workspaceId, next);
		setVisitorChoice(next);
	}, [
		canToggle,
		mode,
		workspaceId
	]);
	const value = (0, import_react.useMemo)(() => ({
		mode,
		canToggle,
		toggle
	}), [
		mode,
		canToggle,
		toggle
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StoreThemeContext.Provider, {
		value,
		children
	});
}
/** Rota-mãe de /store/:workspaceSlug/*: resolve a loja e aplica o seu tema a todas as páginas. */
function StoreThemeLayout() {
	const { workspaceSlug } = useParams$1();
	const { workspaceId } = useResolveStoreWorkspace(workspaceSlug);
	const { data, isPlaceholderData, isSuccess } = useProductPageConfig(workspaceId || void 0);
	const { pathname } = useLocation$1();
	const configReady = !!workspaceId && isSuccess && !isPlaceholderData;
	const config = data?.store_theme ?? DEFAULT_STORE_THEME;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(StoreThemeProvider, {
		workspaceId: workspaceId || "",
		config,
		configReady,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StoreFavicon, { url: data?.favicon_url ?? "" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StoreMetaPixel, { workspaceId: workspaceId || "" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet$1, {}),
			!pathname.includes("/product/") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StoreWhatsAppButton, { workspaceId: workspaceId || void 0 })
		]
	});
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StoreThemeLayout, {});
}
//#endregion
export { RouteComponent as component };
