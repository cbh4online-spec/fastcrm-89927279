//#region node_modules/posthog-js/dist/module.mjs
var t = "u" > typeof window ? window : void 0;
var i = "u" > typeof globalThis ? globalThis : t;
var e = null == i ? void 0 : i.navigator;
var s = null == i ? void 0 : i.document;
var n = null == i ? void 0 : i.location;
var r = null == i ? void 0 : i.fetch;
var o = (null == i ? void 0 : i.XMLHttpRequest) && "withCredentials" in new i.XMLHttpRequest() ? i.XMLHttpRequest : void 0;
var l = null == i ? void 0 : i.AbortController;
var a = null == i ? void 0 : i.CompressionStream;
var h = null == e ? void 0 : e.userAgent;
var u = "undefined" != typeof globalThis ? globalThis : t;
u && "undefined" == typeof self && (u.self = u), u && "undefined" == typeof File && (u.File = function() {});
var c = null != t ? t : {};
var d = "0.16.15";
var v = {
	DEBUG: !1,
	LIB_VERSION: d,
	LIB_NAME: "browser-common",
	JS_SDK_VERSION: d
};
var f = function(t) {
	return t.AnonymousId = "anonymous_id", t.DistinctId = "distinct_id", t.Props = "props", t.EnablePersonProcessing = "enable_person_processing", t.PersonMode = "person_mode", t.FeatureFlagDetails = "feature_flag_details", t.FeatureFlags = "feature_flags", t.FeatureFlagPayloads = "feature_flag_payloads", t.BootstrapFeatureFlagDetails = "bootstrap_feature_flag_details", t.BootstrapFeatureFlags = "bootstrap_feature_flags", t.BootstrapFeatureFlagPayloads = "bootstrap_feature_flag_payloads", t.OverrideFeatureFlags = "override_feature_flags", t.Queue = "queue", t.AiQueue = "ai_queue", t.AiCaptureQueue = "ai_capture_queue", t.LogsQueue = "logs_queue", t.OptedOut = "opted_out", t.SessionId = "session_id", t.SessionStartTimestamp = "session_start_timestamp", t.SessionLastTimestamp = "session_timestamp", t.PersonProperties = "person_properties", t.GroupProperties = "group_properties", t.InstalledAppBuild = "installed_app_build", t.InstalledAppVersion = "installed_app_version", t.SessionReplay = "session_replay", t.PushRegistered = "push_registered", t.SessionReplayEventTriggerActivatedSession = "session_replay_event_trigger_activated_session", t.SessionReplayTriggerGroupsActivation = "session_replay_trigger_groups_activation", t.SurveyLastSeenDate = "survey_last_seen_date", t.SurveysInProgress = "surveys_in_progress", t.SurveysSeen = "surveys_seen", t.Surveys = "surveys", t.RemoteConfig = "remote_config", t.FlagsEndpointWasHit = "flags_endpoint_was_hit", t.DeviceId = "device_id", t;
}({});
var p = function(t) {
	return t.GZipJS = "gzip-js", t.Base64 = "base64", t;
}({});
var _ = [
	"$snapshot",
	"$pageview",
	"$pageleave",
	"$set",
	"survey dismissed",
	"survey sent",
	"survey shown",
	"$identify",
	"$groupidentify",
	"$create_alias",
	"$$client_ingestion_warning",
	"$web_experiment_applied",
	"$feature_enrollment_update",
	"$feature_flag_called"
];
var g = ["token"];
function m(t, i) {
	return -1 !== t.indexOf(i);
}
var y = function(t) {
	return t.trim();
};
var b = function(t) {
	return t.replace(/^\$/, "");
};
function w(t) {
	var i;
	const e = [];
	return null !== (i = JSON.stringify(t, function(t, i) {
		if ("bigint" == typeof i) return i.toString();
		if ("function" != typeof i && "symbol" != typeof i) {
			if (i instanceof Error) return {
				name: i.name,
				message: i.message,
				stack: i.stack
			};
			if (i && "object" == typeof i) {
				for (; e.length > 0 && e[e.length - 1] !== this;) e.pop();
				if (e.includes(i)) return "[Circular]";
				e.push(i);
			}
			return i;
		}
	})) && void 0 !== i ? i : "null";
}
var S = Object.prototype;
var E = S.hasOwnProperty;
var k = S.toString;
var x = Array.isArray || function(t) {
	return "[object Array]" === k.call(t);
};
var T = (t) => "function" == typeof t;
var P = (t) => t === Object(t) && !x(t);
var C = (t) => {
	if (P(t)) {
		for (const i in t) if (E.call(t, i)) return !1;
		return !0;
	}
	return !1;
};
var O = (t) => void 0 === t;
var R = (t) => "[object String]" == k.call(t);
var I = (t) => R(t) && 0 === t.trim().length;
var F = (t) => null === t;
var A = (t) => O(t) || F(t);
var M = (t) => "[object Number]" == k.call(t) && t == t;
var j = (t) => M(t) && t > 0;
var D = (t) => "[object Boolean]" === k.call(t);
var N = (t) => m(_, t);
var L = (t) => m(g, t);
function B(t) {
	return null === t || "object" != typeof t;
}
function U(t, i) {
	return {}.toString.call(t) === `[object ${i}]`;
}
function z(t) {
	switch ({}.toString.call(t)) {
		case "[object Error]":
		case "[object Exception]":
		case "[object DOMException]":
		case "[object DOMError]":
		case "[object WebAssembly.Exception]": return !0;
		default: return q(t, Error);
	}
}
function H(t) {
	return "u" > typeof Event && q(t, Event);
}
function q(t, i) {
	try {
		return t instanceof i;
	} catch (t) {
		return !1;
	}
}
var W = [
	!0,
	"true",
	1,
	"1",
	"yes"
];
var V = (t) => m(W, t);
var G = [
	!1,
	"false",
	0,
	"0",
	"no"
];
function K(t, i, e, s, n, r, o) {
	try {
		var l = t[r](o), a = l.value;
	} catch (t) {
		e(t);
		return;
	}
	l.done ? i(a) : Promise.resolve(a).then(s, n);
}
function J(t) {
	return function() {
		var i = this, e = arguments;
		return new Promise(function(s, n) {
			var r = t.apply(i, e);
			function o(t) {
				K(r, s, n, o, l, "next", t);
			}
			function l(t) {
				K(r, s, n, o, l, "throw", t);
			}
			o(void 0);
		});
	};
}
var Y = [
	"amazonbot",
	"amazonproductbot",
	"app.hypefactors.com",
	"applebot",
	"archive.org_bot",
	"awariobot",
	"backlinksextendedbot",
	"baiduspider",
	"bingbot",
	"bingpreview",
	"chrome-lighthouse",
	"dataforseobot",
	"deepscan",
	"duckduckbot",
	"facebookexternal",
	"facebookcatalog",
	"http://yandex.com/bots",
	"hubspot",
	"ia_archiver",
	"leikibot",
	"linkedinbot",
	"meta-externalagent",
	"mj12bot",
	"msnbot",
	"nessus",
	"petalbot",
	"pinterestbot",
	"prerender",
	"rogerbot",
	"screaming frog",
	"sebot-wa",
	"sitebulb",
	"slackbot",
	"slurp",
	"trendictionbot",
	"turnitin",
	"twitterbot",
	"vercel-screenshot",
	"vercelbot",
	"yahoo! slurp",
	"yandexbot",
	"zoombot",
	"bot.htm",
	"bot.php",
	"(bot;",
	"bot/",
	"crawler",
	"ahrefsbot",
	"ahrefssiteaudit",
	"semrushbot",
	"siteauditbot",
	"splitsignalbot",
	"gptbot",
	"oai-searchbot",
	"chatgpt-user",
	"perplexitybot",
	"better uptime bot",
	"sentryuptimebot",
	"uptimerobot",
	"headlesschrome",
	"lightpanda",
	"cypress",
	"google-hoteladsverifier",
	"adsbot-google",
	"apis-google",
	"duplexweb-google",
	"feedfetcher-google",
	"google favicon",
	"google web preview",
	"google-read-aloud",
	"googlebot",
	"googleother",
	"google-cloudvertexbot",
	"googleweblight",
	"mediapartners-google",
	"storebot-google",
	"google-inspectiontool",
	"bytespider"
];
var Q = /* @__PURE__ */ new Map();
var X = function(t, i = []) {
	if (!t) return !1;
	const e = function(t, i) {
		let e = "";
		for (let t = 0; i.length > t; t++) {
			const s = i[t];
			e += s.length + ":" + s;
		}
		return t.length + ":" + t + "|" + i.length + ":" + e;
	}(t, i), s = Q.get(e);
	if (void 0 !== s) return s;
	const n = t.toLowerCase(), r = Y.concat(i).some((t) => -1 !== n.indexOf(t.toLowerCase()));
	return 256 > Q.size || Q.clear(), Q.set(e, r), r;
};
function Z(t, i, e, s, n) {
	return i > e && (s.warn("min cannot be greater than max."), i = e), M(t) ? t > e ? (s.warn(" cannot be  greater than max: " + e + ". Using max value instead."), e) : i > t ? (s.warn(" cannot be less than min: " + i + ". Using min value instead."), i) : t : (s.warn(" must be a number. using max or fallback. max: " + e + ", fallback: " + n), Z(null != n ? n : e, i, e, s));
}
var tt = class {
	constructor(t) {
		var i;
		this.C = /* @__PURE__ */ new Map(), this.I = -Infinity, this.A = t.A, this.R = Z(t.bucketSize, 0, 100, t.$), this.O = Z(t.refillRate, 0, this.R, t.$), this.F = Z(t.refillInterval, 0, 864e5, t.$), this.N = null !== (i = t.maxBuckets) && void 0 !== i ? i : Infinity;
	}
	j(t, i) {
		const e = Math.floor((i - t.lastAccess) / this.F);
		e > 0 && (t.tokens = Math.min(t.tokens + e * this.O, this.R), t.lastAccess = t.lastAccess + e * this.F);
	}
	B(t) {
		if (t - this.I >= this.F) {
			this.I = t;
			for (const [i, e] of this.C) this.j(e, t), e.tokens === this.R && this.C.delete(i);
		}
	}
	U(t, i) {
		let e = this.C.get(t);
		var s;
		return e || (this.N > this.C.size || this.B(i), this.N > this.C.size ? (e = {
			tokens: this.R,
			lastAccess: i
		}, this.C.set(t, e)) : (null !== (s = this.H) && void 0 !== s || (this.H = {
			tokens: this.R,
			lastAccess: i
		}), e = this.H)), this.j(e, i), e;
	}
	consumeRateLimit(t) {
		var i;
		const e = this.U(String(t), Date.now());
		return 0 === e.tokens || (e.tokens--, 0 === e.tokens && (null == (i = this.A) || i.call(this, t)), 0 === e.tokens);
	}
	stop() {
		this.C.clear(), this.H = void 0, this.I = -Infinity;
	}
};
var it = /* @__PURE__ */ new RegExp("^(?:(4[0-9]{12}(?:[0-9]{3})?)|(5[1-5][0-9]{14})|(6(?:011|5[0-9]{2})[0-9]{12})|(3[47][0-9]{13})|(3(?:0[0-5]|[68][0-9])[0-9]{11})|((?:2131|1800|35[0-9]{3})[0-9]{11}))$");
var et = /[0-9][0-9\s-]*[0-9]/g;
var st = /([\s-]+)/;
var nt = /* @__PURE__ */ new RegExp("^(\\d{3}-?\\d{2}-?\\d{4})$");
function rt(t) {
	let i = 0, e = !1;
	for (let s = t.length - 1; s >= 0; s--) {
		let n = t.charCodeAt(s) - 48;
		e && (n *= 2, n > 9 && (n -= 9)), i += n, e = !e;
	}
	return i % 10 == 0;
}
function ot(t, i, e) {
	if (e - i > 36) return !1;
	const s = Math.max(0, i - 36), n = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, r = t.slice(s, e + 36);
	let o;
	for (; o = n.exec(r);) {
		const t = s + o.index;
		if (i >= t && t + 36 >= e) return !0;
		n.lastIndex = o.index + 1;
	}
	return !1;
}
function lt(t) {
	return t.replace(et, (i, e) => {
		const s = e + i.length, n = i.split(st);
		let r = -1, o = "";
		for (let i = 0; n.length > i; i++) {
			if (i % 2 == 0) {
				let o = "";
				const l = Math.min(n.length, i + 10);
				for (let a = i; l > a && 16 > o.length; a += 2) o += n[a], it.test(o) && rt(o) && !ot(t, e, s) && (r = Math.max(r, a));
			}
			i > r && (o += n[i]);
		}
		return o;
	});
}
var at = (t) => it.test(t.replace(/[- ]/g, "")) || lt(t) !== t;
var ht = "Mobile";
var ut = "Android";
var ct = "Tablet";
var dt = "Android Tablet";
var vt = "iPad";
var ft = "Apple Watch";
var pt = "Safari";
var _t = "BlackBerry";
var gt = "Samsung Internet";
var mt = "Chrome";
var yt = "Chrome iOS";
var bt = "Internet Explorer";
var wt = "Internet Explorer Mobile";
var $t = "Opera";
var St = "Microsoft Edge";
var Et = "Firefox";
var kt = "Firefox iOS";
var xt = "Nintendo";
var Tt = "PlayStation";
var Pt = "Xbox";
var Ct = "Android Mobile";
var Ot = "Mobile Safari";
var Rt = "Windows";
var It = "Windows Phone";
var Ft = "Nokia";
var At = "Ouya";
var Mt = "Generic tablet";
var jt = "Konqueror";
var Dt = "Oculus Browser";
var Nt = "Vivaldi";
var Lt = "Yandex";
var Bt = "Whale";
var Ut = "QQ Browser";
var zt = "DuckDuckGo";
var Ht = "Pale Moon";
var qt = "Waterfox";
var Wt = "Brave";
var Vt = "Claude";
var Gt = "Codex";
var Kt = "ChatGPT";
var Jt = "Google Search App";
var Yt = /* @__PURE__ */ new RegExp("Version/(\\d+(\\.\\d+)?)");
var Qt = /* @__PURE__ */ new RegExp("(Claude|Codex|ChatGPT)\\/(\\d+(\\.\\d+)?)");
var Xt = new RegExp(Pt, "i");
var Zt = /* @__PURE__ */ new RegExp("PlayStation \\w+", "i");
var ti = /* @__PURE__ */ new RegExp("Nintendo \\w+", "i");
var ii = /* @__PURE__ */ new RegExp("BlackBerry|PlayBook|BB10", "i");
var ei = {
	"NT3.51": "NT 3.11",
	"NT4.0": "NT 4.0",
	"5.0": "2000",
	5.1: "XP",
	5.2: "XP",
	"6.0": "Vista",
	6.1: "7",
	6.2: "8",
	6.3: "8.1",
	6.4: "10",
	"10.0": "10"
};
var si = function(t, i, e, s) {
	i = i || "";
	return function(t) {
		return (null == t ? void 0 : t.brave) ? Wt : null;
	}(e) || ((null == s ? void 0 : s.detectGoogleSearchApp) && m(t, "GSA/") ? Jt : m(t, " OPR/") && m(t, "Mini") ? "Opera Mini" : m(t, " OPR/") ? $t : ii.test(t) ? _t : m(t, "IEMobile") || m(t, "WPDesktop") ? wt : m(t, "OculusBrowser") ? Dt : m(t, "SamsungBrowser") ? gt : m(t, "Edge") || m(t, "Edg/") ? St : m(t, "Vivaldi/") ? Nt : m(t, "YaBrowser/") ? Lt : m(t, "Whale/") ? Bt : m(t, "QQBrowser/") && !/MicroMessenger/i.test(t) ? Ut : m(t, "DuckDuckGo/") || m(t, "Ddg/") ? zt : m(t, "Claude/") ? Vt : m(t, "Codex/") ? Gt : m(t, "ChatGPT/") ? Kt : m(t, "FBIOS") ? "Facebook Mobile" : m(t, "UCWEB") || m(t, "UCBrowser") ? "UC Browser" : m(t, "CriOS") ? yt : m(t, "CrMo") || m(t, mt) ? mt : m(t, ut) && m(t, pt) ? Ct : m(t, "FxiOS") ? kt : m(t.toLowerCase(), jt.toLowerCase()) ? jt : m(t, "Brave/") ? Wt : ((t, i) => i && m(i, "Apple") || function(t) {
		return m(t, pt) && !m(t, mt) && !m(t, ut);
	}(t))(t, i) ? m(t, ht) ? Ot : pt : m(t, "PaleMoon/") ? Ht : m(t, "Waterfox/") ? qt : m(t, Et) ? Et : m(t, "MSIE") || m(t, "Trident/") ? bt : m(t, "Gecko") ? Et : "");
};
var ni = {
	[wt]: [/* @__PURE__ */ new RegExp("rv:(\\d+(\\.\\d+)?)")],
	[St]: [/* @__PURE__ */ new RegExp("Edge?\\/(\\d+(\\.\\d+)?)")],
	[mt]: [/* @__PURE__ */ new RegExp("(Chrome|CrMo)\\/(\\d+(\\.\\d+)?)")],
	[yt]: [/* @__PURE__ */ new RegExp("CriOS\\/(\\d+(\\.\\d+)?)")],
	"UC Browser": [/* @__PURE__ */ new RegExp("(UCBrowser|UCWEB)\\/(\\d+(\\.\\d+)?)")],
	[pt]: [Yt],
	[Ot]: [Yt],
	[$t]: [/* @__PURE__ */ new RegExp("(Opera|OPR)\\/(\\d+(\\.\\d+)?)")],
	[Et]: [/* @__PURE__ */ new RegExp("Firefox\\/(\\d+(\\.\\d+)?)")],
	[kt]: [/* @__PURE__ */ new RegExp("FxiOS\\/(\\d+(\\.\\d+)?)")],
	[jt]: [/* @__PURE__ */ new RegExp("Konqueror[:/]?(\\d+(\\.\\d+)?)", "i")],
	[_t]: [/* @__PURE__ */ new RegExp("BlackBerry (\\d+(\\.\\d+)?)"), Yt],
	[Ct]: [/* @__PURE__ */ new RegExp("android\\s(\\d+(\\.\\d+)?)", "i")],
	[gt]: [/* @__PURE__ */ new RegExp("SamsungBrowser\\/(\\d+(\\.\\d+)?)")],
	[Dt]: [/* @__PURE__ */ new RegExp("OculusBrowser\\/(\\d+(\\.\\d+)?)")],
	[Nt]: [/* @__PURE__ */ new RegExp("Vivaldi\\/(\\d+(\\.\\d+)?)")],
	[Lt]: [/* @__PURE__ */ new RegExp("YaBrowser\\/(\\d+(\\.\\d+)?)")],
	[Bt]: [/* @__PURE__ */ new RegExp("Whale\\/(\\d+(\\.\\d+)?)")],
	[Ut]: [/* @__PURE__ */ new RegExp("M?QQBrowser\\/(\\d+(\\.\\d+)?)")],
	[Wt]: [/* @__PURE__ */ new RegExp("Brave\\/(\\d+(\\.\\d+)?)")],
	[Vt]: [Qt],
	[Gt]: [Qt],
	[Kt]: [Qt],
	[zt]: [/* @__PURE__ */ new RegExp("(DuckDuckGo|Ddg)\\/(\\d+(\\.\\d+)?)")],
	[Ht]: [/* @__PURE__ */ new RegExp("PaleMoon\\/(\\d+(\\.\\d+)?)")],
	[qt]: [/* @__PURE__ */ new RegExp("Waterfox\\/(\\d+(\\.\\d+)?)")],
	[Jt]: [/* @__PURE__ */ new RegExp("GSA\\/(\\d+(\\.\\d+)?)")],
	[bt]: [/* @__PURE__ */ new RegExp("(rv:|MSIE )(\\d+(\\.\\d+)?)")],
	Mozilla: [/* @__PURE__ */ new RegExp("rv:(\\d+(\\.\\d+)?)")]
};
var ri = function(t, i, e, s) {
	const r = ni[si(t, i, e, s)];
	if (O(r)) return null;
	for (let i = 0; r.length > i; i++) {
		const e = t.match(r[i]);
		if (e) return parseFloat(e[e.length - 2]);
	}
	return null;
};
var oi = [
	[/* @__PURE__ */ new RegExp("Xbox; Xbox (.*?)[);]", "i"), (t) => [Pt, t && t[1] || ""]],
	[new RegExp(xt, "i"), [xt, ""]],
	[new RegExp(Tt, "i"), [Tt, ""]],
	[ii, [_t, ""]],
	[new RegExp(Rt, "i"), (t, i) => {
		if (/Phone/.test(i) || /WPDesktop/.test(i)) return [It, ""];
		if (new RegExp(ht).test(i) && !/IEMobile\b/.test(i)) return ["Windows Mobile", ""];
		const e = /Windows NT ([0-9.]+)/i.exec(i);
		if (e && e[1]) {
			let t = ei[e[1]] || "";
			return /arm/i.test(i) && (t = "RT"), [Rt, t];
		}
		return [Rt, ""];
	}],
	[/((iPhone|iPad|iPod).*?OS (\d+)_(\d+)_?(\d+)?|iPhone)/, (t) => t && t[3] ? ["iOS", [
		t[3],
		t[4],
		t[5] || "0"
	].join(".")] : ["iOS", ""]],
	[/(watch.*\/(\d+\.\d+\.\d+)|watch os,(\d+\.\d+),)/i, (t) => {
		let i = "";
		return t && t.length >= 3 && (i = O(t[2]) ? t[3] : t[2]), ["watchOS", i];
	}],
	[/* @__PURE__ */ new RegExp("(Android (\\d+)\\.(\\d+)\\.?(\\d+)?|Android)", "i"), (t) => t && t[2] ? [ut, [
		t[2],
		t[3],
		t[4] || "0"
	].join(".")] : [ut, ""]],
	[/Mac OS X (\d+)[_.](\d+)[_.]?(\d+)?/i, (t) => {
		const i = ["Mac OS X", ""];
		return t && t[1] && (i[1] = [
			t[1],
			t[2],
			t[3] || "0"
		].join(".")), i;
	}],
	[/Mac/i, ["Mac OS X", ""]],
	[/CrOS/, ["Chrome OS", ""]],
	[/Linux|debian/i, ["Linux", ""]]
];
var li = function(t) {
	for (let i = 0; oi.length > i; i++) {
		const [e, s] = oi[i], n = e.exec(t), r = n && (T(s) ? s(n, t) : s);
		if (r) return r;
	}
	return ["", ""];
};
var ai = function(t) {
	return ti.test(t) ? xt : Zt.test(t) ? Tt : Xt.test(t) ? Pt : new RegExp(At, "i").test(t) ? At : (/* @__PURE__ */ new RegExp("(Windows Phone|WPDesktop)", "i")).test(t) ? It : /iPad/.test(t) ? vt : /iPod/.test(t) ? "iPod Touch" : /iPhone/.test(t) ? "iPhone" : /(watch)(?: ?os[,/]|\d,\d\/)[\d.]+/i.test(t) ? ft : ii.test(t) ? _t : /(kobo)\s(ereader|touch)/i.test(t) ? "Kobo" : new RegExp(Ft, "i").test(t) ? Ft : /(kf[a-z]{2}wi|aeo[c-r]{2})( bui|\))/i.test(t) || /(kf[a-z]+)( bui|\)).+silk\//i.test(t) ? "Kindle Fire" : /(Android|ZTE)/i.test(t) ? new RegExp(ht).test(t) && !/(9138B|TB782B|Nexus [97]|pixel c|HUAWEISHT|BTV|noble nook|smart ultra 6)/i.test(t) || /pixel[\daxl ]{1,6}/i.test(t) && !/pixel c/i.test(t) || /(huaweimed-al00|tah-|APA|SM-G92|i980|zte|U304AA)/i.test(t) || /lmy47v/i.test(t) && !/QTAQZ3/i.test(t) ? ut : dt : (/* @__PURE__ */ new RegExp("(pda|Mobile)", "i")).test(t) ? "Generic mobile" : new RegExp(ct, "i").test(t) && !(/* @__PURE__ */ new RegExp("Tablet pc", "i")).test(t) ? Mt : "";
};
var hi = function(t, i) {
	var e;
	const s = ai(t);
	return s === vt || s === dt || "Kobo" === s || "Kindle Fire" === s || s === Mt ? ct : s === xt || s === Pt || s === Tt || s === At ? "Console" : s === ft ? "Wearable" : s ? ht : "Android" === (null == i ? void 0 : i.userAgentDataPlatform) && (null !== (e = null == i ? void 0 : i.maxTouchPoints) && void 0 !== e ? e : 0) > 0 ? 600 > Math.min(null !== (n = null == i ? void 0 : i.screenWidth) && void 0 !== n ? n : 0, null !== (r = null == i ? void 0 : i.screenHeight) && void 0 !== r ? r : 0) / (null !== (o = null == i ? void 0 : i.devicePixelRatio) && void 0 !== o ? o : 1) ? ht : ct : "Desktop";
	var n, r, o;
};
var ui = /\bFBAV\/(\d+(?:\.\d+)*)/i;
var ci = [
	[/\bInstagram(?:[ /](\d+(?:\.\d+)*))?\b/i, "Instagram"],
	[/\bBarcelona[ /](\d+(?:\.\d+)*)?/i, "Threads"],
	[
		/\b(?:MessengerForiOS|(?:FBAN|FB_IAB)\/Orca-Android)\b/i,
		"Messenger",
		ui
	],
	[
		/\bFBAN\/EMA\b/i,
		"Facebook Lite",
		ui
	],
	[
		/\b(?:FBIOS|(?:FBAN|FB_IAB)\/(?:FB4A|FBIOS))\b/i,
		"Facebook",
		ui
	],
	[/\bLinkedInApp(?:\]?\/(\d+(?:\.\d+)*))?\b/i, "LinkedIn"],
	[/\bTwitter(?:Android| for (?:iPhone|iPad|Android))(?:\/(\d+(?:\.\d+)*))?\b/i, "Twitter"],
	[
		/\b(?:musical_ly|trill)(?:[_/](\d+\.\d+(?:\.\d+)*))?(?=\b|_)/i,
		"TikTok",
		/\bapp_version\/(\d+(?:\.\d+)*)/i
	],
	[/\b(?:MicroMessenger|WeChat)\/(\d+(?:\.\d+)*)?/i, "WeChat"],
	[/\bLine\/(\d+(?:\.\d+)*)?/i, "Line"],
	[/\bGSA\/(\d+(?:\.\d+)*)?/i, "Google"],
	[/\[Pinterest\/(?:iOS|Android)\b|\bPinterest(?: for (?:Android(?: Tablet)?|iOS))?\/(\d+(?:\.\d+)*)/i, "Pinterest"],
	[/\b(?:WA4A|WAiOS)\/(\d+(?:\.\d+)*)?/i, "WhatsApp"],
	[/\bSnapchat[ /](\d+(?:\.\d+)*)?/i, "Snapchat"],
	[/\bBing(?:Web|Sapphire)\/(\d+(?:\.\d+)*)?/i, "Bing"],
	[
		/\bNAVER\(inapp; search;/i,
		"Naver",
		/\bNAVER\(inapp; search;[^;)]*; (\d+(?:\.\d+)*)/i
	],
	[/\bKAKAOTALK[ /](\d+\.\d+(?:\.\d+)*)?/i, "KakaoTalk"]
];
var di = "[Truncated]";
var vi = "[Unserializable]";
function fi(t) {
	let i = "";
	for (let e = 0; t.length > e; e++) {
		const s = t.charCodeAt(e);
		if (55296 > s || s > 56319) i += 56320 > s || s > 57343 ? t[e] : "�";
		else {
			const s = t.charCodeAt(e + 1);
			56320 > s || s > 57343 ? i += "�" : (i += t[e] + t[e + 1], e++);
		}
	}
	return i;
}
function pi(t, i) {
	if (!i) return t;
	let e = [];
	try {
		e = Object.keys(i);
	} catch (t) {
		e = [];
	}
	for (const s of e) {
		let e;
		try {
			e = i[s];
		} catch (t) {
			e = vi;
		}
		Object.defineProperty(t, s, {
			value: e,
			enumerable: !0,
			writable: !0,
			configurable: !0
		});
	}
	return t;
}
var _i = 3e5;
var gi = class {
	record(t) {
		if ("too-large" === t.kind) return;
		if ("retry-later" !== t.kind) return void this.reset();
		if (!t.retryAfterMs) return;
		const i = this.isOpen(), e = Date.now(), s = Math.min(t.retryAfterMs, _i);
		if (!i) return this.W = e, void (this.V = e + s);
		this.V = Math.max(this.V, Math.min(e + s, this.W + _i));
	}
	remainingMs() {
		const t = Date.now();
		if (this.W - 5e3 > t) return this.reset(), 0;
		const i = Math.min(_i, Math.max(0, this.V - t));
		return 0 === i && this.reset(), i;
	}
	isOpen() {
		return this.remainingMs() > 0;
	}
	reset() {
		this.V = 0, this.W = 0;
	}
	constructor() {
		this.V = 0, this.W = 0;
	}
};
var mi = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function yi(t, i) {
	return "string" == typeof (e = t) && mi.test(e) ? t : i();
	var e;
}
function bi(t, i) {
	const e = new Error(i);
	try {
		Object.defineProperty(e, "name", {
			value: t,
			writable: !0,
			enumerable: !0,
			configurable: !0
		});
	} catch (t) {}
	return e;
}
function wi(t) {
	return t ? t.split("#")[0] : t;
}
function $i(t) {
	try {
		return t();
	} catch (t) {
		return;
	}
}
function Si(t, i) {
	const e = setTimeout(t, i);
	return null != e && e.unref && e?.unref(), e;
}
function Ei(t, i, e) {
	return ki.apply(this, arguments);
}
function ki() {
	return (ki = J(function* (t, i, e) {
		let s;
		try {
			return yield Promise.race([t, new Promise((t, n) => {
				s = Si(() => {
					try {
						e?.(), t();
					} catch (t) {
						n(t);
					}
				}, i);
			})]);
		} finally {
			clearTimeout(s);
		}
	})).apply(this, arguments);
}
function xi(t) {
	return xi = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t) {
		return typeof t;
	} : function(t) {
		return t && "function" == typeof Symbol && t.constructor === Symbol && t !== Symbol.prototype ? "symbol" : typeof t;
	}, xi(t);
}
function Ti(t, i, e) {
	return (i = function(t) {
		var i = function(t) {
			if ("object" != xi(t) || !t) return t;
			var i = t[Symbol.toPrimitive];
			if (void 0 !== i) {
				var e = i.call(t, "string");
				if ("object" != xi(e)) return e;
				throw new TypeError("@@toPrimitive must return a primitive value.");
			}
			return String(t);
		}(t);
		return "symbol" == xi(i) ? i : i + "";
	}(i)) in t ? Object.defineProperty(t, i, {
		value: e,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : t[i] = e, t;
}
function Pi(t, i) {
	var e = Object.keys(t);
	if (Object.getOwnPropertySymbols) {
		var s = Object.getOwnPropertySymbols(t);
		i && (s = s.filter(function(i) {
			return Object.getOwnPropertyDescriptor(t, i).enumerable;
		})), e.push.apply(e, s);
	}
	return e;
}
function Ci(t) {
	for (var i = 1; arguments.length > i; i++) {
		var e = null != arguments[i] ? arguments[i] : {};
		i % 2 ? Pi(Object(e), !0).forEach(function(i) {
			Ti(t, i, e[i]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(t, Object.getOwnPropertyDescriptors(e)) : Pi(Object(e)).forEach(function(i) {
			Object.defineProperty(t, i, Object.getOwnPropertyDescriptor(e, i));
		});
	}
	return t;
}
var Oi;
var Ri;
var Ii;
var Fi;
function Ai(t) {
	var i;
	const e = globalThis._posthogChunkIds, s = globalThis._debugIds;
	if (!e && !s) return;
	const n = e ? Object.keys(e) : [], r = s ? Object.keys(s) : [];
	if (Fi && Mi(e, n, Ri) && Mi(s, r, Ii)) return Fi;
	Ri = e ? Ci({}, e) : void 0, Ii = s ? Ci({}, s) : void 0, Fi = {}, null !== (i = Oi) && void 0 !== i || (Oi = {});
	const o = (i, e) => {
		for (const n of i) {
			const i = e[n];
			if (!i) continue;
			const r = null == Oi ? void 0 : Oi[n];
			if (r) {
				Fi[r] = i;
				continue;
			}
			const o = t(n);
			for (let t = o.length - 1; t >= 0; t--) {
				var s;
				const e = null == (s = o[t]) ? void 0 : s.filename;
				if (e) {
					Fi[e] = i, Oi[n] = e;
					break;
				}
			}
		}
	};
	return s && o(r, s), e && o(n, e), Fi;
}
function Mi(t, i, e) {
	return t && e ? i.length === Object.keys(e).length && i.every((i) => t[i] === e[i]) : t === e;
}
var ji = class {
	constructor(t, i, e = []) {
		this.coercers = t, this.stackParser = i, this.modifiers = e;
	}
	buildFromUnknown(t, i = {}) {
		const e = i && i.mechanism || {
			handled: !0,
			type: "generic"
		}, s = this.buildCoercingContext(e, i, 0).apply(t), n = this.buildParsingContext(i), r = this.parseStacktrace(s, n);
		return {
			$exception_list: this.convertToExceptionList(r, e),
			$exception_level: "error"
		};
	}
	modifyFrames(t) {
		var i = this;
		return J(function* () {
			for (const e of t) e.stacktrace && e.stacktrace.frames && x(e.stacktrace.frames) && (e.stacktrace.frames = yield i.applyModifiers(e.stacktrace.frames));
			return t;
		})();
	}
	coerceFallback(t) {
		var i;
		return {
			type: "Error",
			value: "Unknown error",
			stack: null == (i = t.syntheticException) ? void 0 : i.stack,
			synthetic: !0
		};
	}
	parseStacktrace(t, i) {
		var e;
		let s, n;
		if (null != t.cause && (s = this.parseStacktrace(t.cause, i)), "" != t.stack && null != t.stack) try {
			n = this.applyChunkIds(this.stackParser(function(t) {
				var i;
				const e = null !== (i = t.stack) && void 0 !== i ? i : "", s = `${t.type}: ${t.value}`;
				return !t.synthetic && t.value.includes("\n") && e.startsWith(s) ? e.slice(s.length) : e;
			}(t), t.synthetic ? i.skipFirstLines : 0), i.chunkIdMap);
		} catch (t) {}
		return Ci(Ci({}, t), {}, {
			cause: s,
			stack: n,
			errors: null == (e = t.errors) ? void 0 : e.map((t) => this.parseStacktrace(t, i))
		});
	}
	applyChunkIds(t, i) {
		return t.map((t) => (t.filename && i && (t.chunk_id = i[t.filename]), t));
	}
	applyCoercers(t, i) {
		for (const e of this.coercers) if (e.match(t)) return e.coerce(t, i);
		return this.coerceFallback(i);
	}
	applyModifiers(t) {
		var i = this;
		return J(function* () {
			let e = t;
			for (const t of i.modifiers) e = yield t(e);
			return e;
		})();
	}
	convertToExceptionList(t, i) {
		const e = [], s = (t, n, r) => {
			var o;
			const l = e.length, a = void 0 === n ? Ci(Ci({ type: "string" == typeof i.type && i.type.length > 0 ? i.type : "generic" }, "boolean" == typeof i.handled ? { handled: i.handled } : void 0 === i.handled ? { handled: !0 } : {}), {}, {
				synthetic: "boolean" == typeof i.synthetic ? i.synthetic : t.synthetic,
				exception_id: l
			}) : {
				type: "chained",
				source: r,
				synthetic: t.synthetic,
				exception_id: l,
				parent_id: n
			}, h = {
				type: t.type,
				value: t.value,
				mechanism: a
			};
			t.stack && (h.stacktrace = {
				type: "raw",
				frames: t.stack
			}), e.push(h), t.cause && s(t.cause, l, "cause");
			for (const i of null !== (o = t.errors) && void 0 !== o ? o : []) s(i, l, "member");
		};
		return s(t), e;
	}
	buildParsingContext(t) {
		var i;
		return {
			chunkIdMap: Ai(this.stackParser),
			skipFirstLines: null !== (i = t.skipFirstLines) && void 0 !== i ? i : 1
		};
	}
	getAggregateErrors(t) {
		try {
			if (z(t)) {
				let e = Object.getPrototypeOf(t);
				for (let s = 0; e && 100 > s; s++) {
					var i;
					const s = null == (i = Object.getOwnPropertyDescriptor(e, "constructor")) ? void 0 : i.value;
					if ("function" == typeof s && "AggregateError" === s.name) {
						const i = t.errors;
						return x(i) ? i : void 0;
					}
					e = Object.getPrototypeOf(e);
				}
			}
		} catch (t) {}
	}
	buildCoercingContext(t, i, e = 0) {
		let s = 0, n = 0, r = !1;
		const o = /* @__PURE__ */ new Set(), l = [], a = {}, h = (t, i, e = 0) => {
			const h = u(i, e), c = h.apply;
			if (h.apply = (i) => {
				l.push(t);
				try {
					return c(i);
				} finally {
					l.pop();
				}
			}, e > 4 || e > 0 && -1 !== l.indexOf(t)) return this.coerceFallback(h);
			const d = "object" == typeof t && null !== t || "function" == typeof t;
			if (0 === e && s >= 50 || d && o.has(t)) return;
			d && o.add(t), 0 === e && s++;
			const v = this.getAggregateErrors(t);
			let f, p;
			r || (r = !!v);
			try {
				if (f = this.applyCoercers(t, h), !f) throw a;
			} catch (t) {
				if (t === a) return void (0 === e && s--);
				if (!r) throw t;
				f = this.coerceFallback(h);
			}
			if (!v || s >= 50) return f;
			try {
				p = v.length;
			} catch (t) {
				return f;
			}
			if (!Number.isInteger(p) || 0 > p || p > 4294967295) return f;
			const _ = [];
			for (let t = 0; 50 > s && 1e3 > n && p > t; t++) {
				let e;
				n++;
				try {
					e = h.next(v[t]);
				} catch (t) {
					s++, e = this.coerceFallback(u(i + 1));
				}
				e && _.push(e);
			}
			return Ci(Ci({}, f), {}, { errors: _ });
		}, u = (e, s = 0) => Ci(Ci({}, i), {}, {
			syntheticException: 0 == e ? i.syntheticException : void 0,
			mechanism: 0 == e ? t : {},
			apply(t) {
				const i = h(t, e, s + 1);
				if (!i) throw a;
				return i;
			},
			next: (t) => h(t, e + 1)
		}), c = u(e);
		return Ci(Ci({}, c), {}, { apply: (t) => {
			var i;
			return null !== (i = h(t, e)) && void 0 !== i ? i : this.coerceFallback(c);
		} });
	}
};
var Di = /^([a-z][a-z0-9.+-]+):/i;
var Ni = [
	"http",
	"https",
	"file",
	"blob",
	"app",
	"capacitor",
	"ionic",
	"webpack",
	"webpack-internal",
	"ng"
];
function Li(t) {
	if (!t || "<anonymous>" === t) return !1;
	const i = Di.exec(t);
	return !i || Ni.includes(i[1].toLowerCase());
}
function Bi(t, i, e, s, n) {
	const r = {
		platform: t,
		filename: i,
		function: "<anonymous>" === e ? "?" : e,
		in_app: Li(i)
	};
	return O(s) || (r.lineno = s), O(n) || (r.colno = n), r;
}
var Ui = (t, i) => {
	const e = -1 !== t.indexOf("safari-extension"), s = -1 !== t.indexOf("safari-web-extension");
	return e || s ? [-1 !== t.indexOf("@") ? t.split("@")[0] : "?", e ? `safari-extension:${i}` : `safari-web-extension:${i}`] : [t, i];
};
var zi = /^\s*at (\S+?)(?::(\d+))(?::(\d+))\s*$/i;
var Hi = /^\s*at (?:(.+?\)(?: \[.+\])?|.*?) ?\((?:address at )?)?(?:async )?((?:<anonymous>|[-a-z]+:|.*bundle|\/)?.*?)(?::(\d+))?(?::(\d+))?\)?\s*$/i;
var qi = /\((\S*)(?::(\d+))(?::(\d+))\)/;
var Wi = (t, i) => {
	const e = zi.exec(t);
	if (e) {
		const [, t, s, n] = e;
		return Bi(i, t, "?", +s, +n);
	}
	const s = Hi.exec(t);
	if (s) {
		if (s[2] && 0 === s[2].indexOf("eval")) {
			const t = qi.exec(s[2]);
			t && (s[2] = t[1], s[3] = t[2], s[4] = t[3]);
		}
		const [t, e] = Ui(s[1] || "?", s[2]);
		return Bi(i, e, t, s[3] ? +s[3] : void 0, s[4] ? +s[4] : void 0);
	}
};
var Vi = /^\s*(.*?)(?:\((.*?)\))?(?:^|@)?((?:[-a-z]+)?:\/.*?|\[native code\]|[^@]*(?:bundle|\d+\.js)|\/[\w\-. /=]+)(?::(\d+))?(?::(\d+))?\s*$/i;
var Gi = /(\S+) line (\d+)(?: > eval line \d+)* > eval/i;
var Ki = (t, i) => {
	const e = Vi.exec(t);
	if (e) {
		if (e[3] && e[3].indexOf(" > eval") > -1) {
			const t = Gi.exec(e[3]);
			t && (e[1] = e[1] || "eval", e[3] = t[1], e[4] = t[2], e[5] = "");
		}
		let t = e[3], s = e[1] || "?";
		return [s, t] = Ui(s, t), Bi(i, t, s, e[4] ? +e[4] : void 0, e[5] ? +e[5] : void 0);
	}
};
var Ji = /\(error: (.*)\)/;
function Yi(t, i) {
	return t.filename === i.filename && t.function === i.function && t.module === i.module && t.lineno === i.lineno && t.colno === i.colno;
}
function Qi(t) {
	for (let i = 1; 10 >= i; i++) {
		const e = t.length - 2 * i;
		if (0 > e) break;
		let s = !0;
		for (let n = 0; i > n; n++) if (!Yi(t[e + n], t[e + i + n])) {
			s = !1;
			break;
		}
		if (s) {
			for (let s = 0; i > s; s++) t[e + s] = t[e + i + s];
			return t.length = e + i, {
				start: e,
				length: i
			};
		}
	}
}
function Xi(t, i) {
	const e = i.start + i.length, s = te(t, i);
	s && t.splice(e + s === t.length ? e : i.start, s);
}
function Zi(t, i) {
	let e = i.start;
	for (; e > 0 && Yi(t[e - 1], t[e - 1 + i.length]);) e--;
	return i.start - e;
}
function te(t, i) {
	const e = i.start + i.length;
	let s = e;
	for (; t.length > s && Yi(t[s], t[s - i.length]);) s++;
	return s - e;
}
function ie(t, i) {
	const e = i[0];
	let s = t.length - (e ? Zi(t, e) : 0);
	for (const e of i) s -= te(t, e);
	return s;
}
function ee(t, i, e) {
	for (let s = 0; t.length > s; s++) {
		const n = t[(i + s) % t.length], r = t[(e + s) % t.length];
		if (n !== r) return r > n;
	}
	return !1;
}
var se = class {
	match(t) {
		return this.isDOMException(t) || this.isDOMError(t);
	}
	coerce(t, i) {
		const e = R(t.stack);
		return {
			type: this.getType(t),
			value: this.getValue(t),
			stack: e ? t.stack : void 0,
			cause: t.cause ? i.next(t.cause) : void 0,
			synthetic: !1
		};
	}
	getType(t) {
		return this.isDOMError(t) ? "DOMError" : "DOMException";
	}
	getValue(t) {
		const i = t.name || (this.isDOMError(t) ? "DOMError" : "DOMException");
		return t.message ? `${i}: ${t.message}` : i;
	}
	isDOMException(t) {
		return U(t, "DOMException");
	}
	isDOMError(t) {
		return U(t, "DOMError");
	}
};
var ne = class {
	match(t) {
		return z(t);
	}
	coerce(t, i) {
		var e;
		const s = this.getStack(t), n = void 0 === s ? null == (e = i.syntheticException) ? void 0 : e.stack : void 0, r = !!n;
		return {
			type: this.getType(t),
			value: this.getMessage(t, i),
			stack: null != s ? s : n,
			cause: t.cause ? i.next(t.cause) : void 0,
			synthetic: r
		};
	}
	getType(t) {
		return t.name || t.constructor.name;
	}
	getMessage(t, i) {
		const e = t.message;
		return String(e.error && "string" == typeof e.error.message ? e.error.message : e);
	}
	getStack(t) {
		try {
			const i = t.stacktrace;
			if ("string" == typeof i && i.length > 0) return i;
			const e = t.stack;
			return "string" == typeof e && e.length > 0 ? e : void 0;
		} catch (t) {
			return;
		}
	}
};
var re = class {
	match(t) {
		return !!U(t, "ErrorEvent") && (null != t.error || this.cs(t));
	}
	coerce(t, i) {
		var e;
		if (null != t.error) return i.apply(t.error);
		const s = i.apply(t.message);
		return Ci(Ci({}, s), {}, {
			stack: null !== (e = this.hs(t)) && void 0 !== e ? e : s.stack,
			synthetic: !0
		});
	}
	cs(t) {
		return R(t.message) && t.message.length > 0;
	}
	hs(t) {
		var i, e;
		const s = t, n = null !== (i = s.lineno) && void 0 !== i ? i : 0, r = null !== (e = s.colno) && void 0 !== e ? e : 0;
		if (R(s.filename) && 0 !== s.filename.length && 0 !== n) return `Error\n    at ${s.filename}:${n}:${r}`;
	}
};
var oe = /^(?:[Uu]ncaught (?:exception: )?)?(?:((?:Eval|Internal|Range|Reference|Syntax|Type|URI|)Error): )?(.*)$/i;
var le = class {
	match(t) {
		return "string" == typeof t;
	}
	coerce(t, i) {
		var e;
		const [s, n] = this.getInfos(t);
		return {
			type: null != s ? s : "Error",
			value: null != n ? n : t,
			stack: null == (e = i.syntheticException) ? void 0 : e.stack,
			synthetic: !0
		};
	}
	getInfos(t) {
		let i = "Error", e = t;
		const s = t.match(oe);
		return s && (i = s[1], e = s[2]), [i, e];
	}
};
var ae = [
	"fatal",
	"error",
	"warning",
	"log",
	"info",
	"debug"
];
function he(t, i = 40) {
	const e = Object.keys(t);
	if (e.sort(), !e.length) return "[object has no keys]";
	let s = "";
	for (const t of e) {
		const e = s ? `${s}, ${t}` : t;
		if (e.length > i) break;
		s = e;
	}
	return s;
}
var ue = class {
	match(t) {
		return "object" == typeof t && null !== t;
	}
	coerce(t, i) {
		var e, s;
		const n = this.getErrorPropertyFromObject(t);
		return n ? i.apply(n) : {
			type: this.getType(t),
			value: this.getValue(t),
			stack: null !== (e = this.getStack(t)) && void 0 !== e ? e : null == (s = i.syntheticException) ? void 0 : s.stack,
			level: this.isSeverityLevel(t.level) ? t.level : "error",
			synthetic: !0
		};
	}
	getType(t) {
		if (H(t)) return t.constructor.name;
		const i = "name" in t ? t.name : void 0;
		return R(i) && !I(i) ? i : "Error";
	}
	getValue(t) {
		if ("name" in t && "string" == typeof t.name) {
			let i = `'${t.name}' captured as exception`;
			return "message" in t && "string" == typeof t.message && (i += ` with message: '${t.message}'`), i;
		}
		if ("message" in t && "string" == typeof t.message) return t.message;
		const i = this.getObjectClassName(t);
		return `${i && "Object" !== i ? `'${i}'` : "Object"} captured as exception with keys: ${he(t)}`;
	}
	isSeverityLevel(t) {
		return R(t) && !I(t) && ae.indexOf(t) >= 0;
	}
	getStack(t) {
		try {
			return R(t.stacktrace) && t.stacktrace.length > 0 ? t.stacktrace : R(t.stack) && t.stack.length > 0 ? t.stack : void 0;
		} catch (t) {
			return;
		}
	}
	getErrorPropertyFromObject(t) {
		for (const i in t) if ({}.hasOwnProperty.call(t, i)) {
			const e = t[i];
			if (z(e)) return e;
		}
	}
	getObjectClassName(t) {
		try {
			const i = Object.getPrototypeOf(t);
			return i ? i.constructor.name : void 0;
		} catch (t) {
			return;
		}
	}
};
var ce = class {
	match(t) {
		return H(t);
	}
	coerce(t, i) {
		var e;
		const s = t.constructor.name;
		return {
			type: s,
			value: `${s} captured as exception with keys: ${he(t)}`,
			stack: null == (e = i.syntheticException) ? void 0 : e.stack,
			synthetic: !0
		};
	}
};
var de = class {
	match(t) {
		return B(t);
	}
	coerce(t, i) {
		var e;
		return {
			type: "Error",
			value: `Primitive value captured as exception: ${String(t)}`,
			stack: null == (e = i.syntheticException) ? void 0 : e.stack,
			synthetic: !0
		};
	}
};
var ve = class {
	match(t) {
		return U(t, "PromiseRejectionEvent") || this.isCustomEventWrappingRejection(t);
	}
	isCustomEventWrappingRejection(t) {
		if (!H(t)) return !1;
		try {
			const i = t.detail;
			return null != i && "object" == typeof i && "reason" in i;
		} catch (t) {
			return !1;
		}
	}
	coerce(t, i) {
		var e;
		const s = this.getUnhandledRejectionReason(t);
		return B(s) ? {
			type: "UnhandledRejection",
			value: `Non-Error promise rejection captured with value: ${String(s)}`,
			stack: null == (e = i.syntheticException) ? void 0 : e.stack,
			synthetic: !0
		} : i.apply(s);
	}
	getUnhandledRejectionReason(t) {
		try {
			if ("reason" in t) return t.reason;
			if ("detail" in t && null != t.detail && "object" == typeof t.detail && "reason" in t.detail) return t.detail.reason;
		} catch (t) {}
		return t;
	}
};
var fe = "$message";
var pe = "$timestamp";
var _e = /* @__PURE__ */ new Set([fe, pe]);
var ge = {
	enabled: !0,
	max_bytes: 32768
};
function me(t) {
	var i;
	return t ? {
		enabled: null !== (i = t.enabled) && void 0 !== i ? i : ge.enabled,
		max_bytes: be(t.max_bytes, ge.max_bytes)
	} : Ci({}, ge);
}
var ye = class {
	constructor(t) {
		this.tl = [], this.el = 0, this.Y = me(t);
	}
	setConfig(t) {
		this.Y = me(t), this.il();
	}
	add(t) {
		const i = function(t) {
			let i;
			try {
				i = w(t);
			} catch (t) {
				return;
			}
			try {
				const t = JSON.parse(i);
				if (!P(t)) return;
				const e = t, s = e[fe], n = e[pe];
				if (!R(s) || 0 === s.trim().length) return;
				if (!R(n) && !M(n)) return;
				return {
					step: e,
					json: i
				};
			} catch (t) {
				return;
			}
		}(t);
		if (!i) return;
		const e = function(t) {
			if ("u" > typeof TextEncoder) return new TextEncoder().encode(t).length;
			const i = encodeURIComponent(t);
			let e = 0;
			for (let t = 0; i.length > t; t++) "%" === i[t] ? (e += 1, t += 2) : e += 1;
			return e;
		}(i.json);
		e > this.Y.max_bytes || (this.tl.push({
			step: i.step,
			bytes: e
		}), this.el += e, this.il());
	}
	getAttachable() {
		return this.tl.map((t) => t.step);
	}
	clear() {
		this.tl = [], this.el = 0;
	}
	clearThrough(t) {
		const i = this.tl.findIndex((i) => i.step === t);
		if (-1 !== i) {
			for (let t = 0; i >= t; t++) this.el -= this.tl[t].bytes;
			this.tl.splice(0, i + 1);
		}
	}
	size() {
		return this.tl.length;
	}
	il() {
		for (; this.el > this.Y.max_bytes && this.tl.length > 0;) {
			const t = this.tl.shift();
			t && (this.el -= t.bytes);
		}
	}
};
function be(t, i) {
	if (!M(t) || Infinity === t || -Infinity === t) return i;
	const e = Math.floor(t);
	return 0 > e ? i : e;
}
var we = (t) => {
	if ("string" != typeof t) return t;
	try {
		return JSON.parse(t);
	} catch (i) {
		return t;
	}
};
function $e(t) {
	return "string" == typeof t || t;
}
function Se(t) {
	return "string" == typeof t ? t : void 0;
}
var Ee = [
	"$feature_flag",
	"$feature_flag_response",
	"$feature_flag_has_experiment",
	"$feature_flag_id",
	"$feature_flag_version",
	"$feature_flag_reason",
	"$feature_flag_request_id",
	"$feature_flag_evaluated_at",
	"$feature_flag_error",
	"locally_evaluated",
	"$groups",
	"$process_person_profile",
	"$geoip_disable",
	"$ip",
	"$cookieless_mode",
	"$raw_user_agent",
	"$host",
	"$timezone",
	"$cookieless_extra",
	"$referring_domain",
	"utm_source",
	"utm_medium",
	"utm_campaign",
	"utm_content",
	"utm_term",
	"gad_source",
	"mc_cid",
	"gclid",
	"gclsrc",
	"dclid",
	"gbraid",
	"wbraid",
	"fbclid",
	"msclkid",
	"twclid",
	"li_fat_id",
	"igshid",
	"ttclid",
	"rdt_cid",
	"epik",
	"qclid",
	"sccid",
	"oppref",
	"bfcid",
	"irclid",
	"_kx",
	"$session_id",
	"$window_id",
	"$lib",
	"$lib_version",
	"$device_id",
	"$is_server",
	"$release_id"
];
var ke = [
	"$current_url",
	"$browser",
	"$browser_version",
	"$os",
	"$os_name",
	"$os_version",
	"$device_type",
	"$viewport_width",
	"$viewport_height"
];
var xe = "NativeGzipValidationError";
var Te = (t) => t.length >= 2 && 31 === t[0] && 139 === t[1];
var Pe = (t, i) => t === p.GZipJS || i === p.GZipJS || "gzip" === i;
var Ce = (t) => !(!t || "object" != typeof t) && "NotReadableError" === ("name" in t ? String(t.name) : "");
var Oe;
var Re = (t) => {
	throw bi(xe, `Native gzip produced invalid output: ${t}`);
};
var Ie = 0;
var Fe = !1;
var Ae = (Me = J(function* (t, i) {
	18 > t.size && Re("too-short");
	const e = new Uint8Array(yield t.slice(0, 10).arrayBuffer());
	Te(e) && 8 === e[2] || Re("invalid-header");
	const s = new DataView(yield t.slice(t.size - 8).arrayBuffer()), n = i.length >>> 0;
	s.getUint32(4, !0) !== n && Re("invalid-size"), (Fe || 3 > Ie) && (s.getUint32(0, !0) !== ((t) => {
		const i = (() => {
			if (Oe) return Oe;
			Oe = [];
			for (let t = 0; 256 > t; t++) {
				let i = t;
				for (let t = 0; 8 > t; t++) i = 1 & i ? 3988292384 ^ i >>> 1 : i >>> 1;
				Oe[t] = i >>> 0;
			}
			return Oe;
		})();
		let e = 4294967295;
		for (let s = 0; t.length > s; s++) e = i[255 & (e ^ t[s])] ^ e >>> 8;
		return (4294967295 ^ e) >>> 0;
	})(i) && (Fe = !0, Re("invalid-crc")), Ie++);
}), function(t, i) {
	return Me.apply(this, arguments);
});
var Me;
function je() {
	return je = J(function* (t, i = !0, e) {
		try {
			const i = new TextEncoder().encode(t), e = new globalThis.CompressionStream("gzip"), r = e.writable.getWriter(), o = (n = J(function* () {
				for (let t = 0; i.length > t; t += 65536) yield r.write(i.subarray(t, t + 65536));
				yield r.close();
			}), function() {
				return n.apply(this, arguments);
			})().catch((s = J(function* (t) {
				try {
					yield r.abort(t);
				} catch (t) {}
				throw t;
			}), function(t) {
				return s.apply(this, arguments);
			})), l = new Response(e.readable).blob(), [a] = yield Promise.all([l, o]);
			return yield Ae(a, i), a;
		} catch (t) {
			if (null == e ? void 0 : e.rethrow) throw t;
			return i && console.error("Failed to gzip compress data", t), null;
		}
		var s, n;
	}), je.apply(this, arguments);
}
var De = {}.propertyIsEnumerable;
function Ne(t, i) {
	try {
		return Ue(t, i, {
			ancestors: /* @__PURE__ */ new WeakSet(),
			remainingNodes: 1e4
		}, 0);
	} catch (t) {
		return [];
	}
}
function Le(t, i, e, s) {
	if (0 >= e.remainingNodes) return { stringValue: di };
	if (e.remainingNodes--, D(t)) return { boolValue: t };
	if ("bigint" == typeof t) return function(t, i) {
		const e = t.toString(), s = BigInt("9223372036854775808");
		return t >= s || -s > t ? (i?.debug(`Attribute ${e} is outside the int64 range; encoding it as a string`), { stringValue: e }) : { intValue: e };
	}(t, i);
	if ("number" == typeof t) {
		if (!Number.isFinite(t)) return { stringValue: String(t) };
		if (Number.isInteger(t)) {
			if (Number.isSafeInteger(t)) return { intValue: String(t) };
			if (typeof BigInt > "u") return { stringValue: String(t) };
			const e = BigInt(t).toString();
			return t >= 0x8000000000000000 || -0x8000000000000000 > t ? (i?.debug(`Attribute ${e} is outside the int64 range; encoding it as a string`), { stringValue: e }) : { intValue: e };
		}
		return { doubleValue: t };
	}
	if ("string" == typeof t) return { stringValue: fi(t) };
	if ("function" == typeof t) return { stringValue: "[Function]" };
	if ("symbol" == typeof t) return { stringValue: String(t) };
	if ("object" == typeof t && null !== t) {
		if (e.ancestors.has(t)) return { stringValue: "[Circular]" };
		if (s >= 20) return { stringValue: di };
		if (t instanceof Date) {
			const i = t.getTime(), e = Number.isFinite(i) ? t.toISOString() : String(t);
			return { stringValue: "string" == typeof e ? fi(e) : String(e) };
		}
		e.ancestors.add(t);
		try {
			try {
				const n = t.toJSON;
				if ("function" == typeof n) return Le(n.call(t), i, e, s + 1);
			} catch (t) {}
			return x(t) ? { arrayValue: { values: Be(t, i, e, s + 1) } } : { kvlistValue: { values: Ue(t, i, e, s + 1) } };
		} finally {
			e.ancestors.delete(t);
		}
	}
	return { stringValue: fi(String(t)) };
}
function Be(t, i, e, s) {
	const n = [], r = Math.min(t.length, 1e3);
	let o = 0;
	for (; r > o && e.remainingNodes > 0; o++) try {
		const r = o in t ? t[o] : void 0;
		if (A(r)) continue;
		n.push(Le(r, i, e, s));
	} catch (t) {
		n.push({ stringValue: vi });
	}
	return t.length > o && n.push({ stringValue: di }), n;
}
function Ue(t, i, e, s) {
	const n = [];
	for (const r in t) if (De.call(t, r)) {
		if (!r) {
			i?.debug("Dropping an attribute with an empty key");
			continue;
		}
		if (n.length >= 1e3 || 0 >= e.remainingNodes) {
			i?.debug("Attributes truncated: the value exceeds the OTLP encoder budget");
			break;
		}
		try {
			const o = t[r];
			if (F(o) || O(o)) continue;
			n.push({
				key: fi(r),
				value: Le(o, i, e, s)
			});
		} catch (t) {
			n.push({
				key: fi(r),
				value: { stringValue: vi }
			});
		}
	}
	return n;
}
var ze = [
	"service.name",
	"deployment.environment",
	"service.version",
	"telemetry.sdk.name",
	"telemetry.sdk.version"
];
function He(t, i) {
	const e = pi({}, t), s = {};
	for (const t of ze) ({}).hasOwnProperty.call(e, t) && (s[t] = e[t], delete e[t]);
	return [...Ne(e, i), ...Ne(s, i)];
}
var qe = {
	darwin: "macOS",
	win32: "Windows",
	cygwin: "Windows",
	linux: "Linux",
	android: "Android",
	freebsd: "FreeBSD",
	openbsd: "OpenBSD",
	netbsd: "NetBSD",
	sunos: "SunOS",
	aix: "AIX",
	haiku: "Haiku",
	"Mac OS X": "macOS"
};
var We = {
	text: "INFO",
	number: 9
};
var Ve = {
	trace: {
		text: "TRACE",
		number: 1
	},
	debug: {
		text: "DEBUG",
		number: 5
	},
	info: We,
	warn: {
		text: "WARN",
		number: 13
	},
	error: {
		text: "ERROR",
		number: 17
	},
	fatal: {
		text: "FATAL",
		number: 21
	}
};
function Ge(t) {
	try {
		return fi(String(t));
	} catch (t) {
		return vi;
	}
}
function Ke(t, i, e, s) {
	const { text: r, number: o } = Ve[t.level || "info"] || We, l = function(t = Date.now()) {
		return String(t) + "000000";
	}(M(s) ? s : void 0), a = {};
	i.distinctId && (a.posthogDistinctId = i.distinctId), i.sessionId && (a.sessionId = i.sessionId), i.windowId && (a["window.id"] = i.windowId), A(i.sessionStartTimestamp) || (a.sessionStartTimestamp = String(i.sessionStartTimestamp)), A(i.lastActivityTimestamp) || (a.lastActivityTimestamp = String(i.lastActivityTimestamp)), i.currentUrl && (a["url.full"] = i.currentUrl), i.screenName && (a["screen.name"] = i.screenName), i.appState && (a["app.state"] = i.appState), i.activeFeatureFlags && i.activeFeatureFlags.length > 0 && (a.feature_flags = i.activeFeatureFlags);
	const h = Ci({}, a), u = t.attributes;
	if (u) {
		let t = [];
		try {
			t = Object.keys(u);
		} catch (i) {
			t = [];
		}
		for (const i of t) {
			let t;
			try {
				t = u[i];
			} catch (i) {
				t = vi;
			}
			Object.defineProperty(h, i, {
				value: t,
				enumerable: !0,
				writable: !0,
				configurable: !0
			});
		}
	}
	const c = {
		timeUnixNano: l,
		observedTimeUnixNano: l,
		severityNumber: o,
		severityText: r,
		body: { stringValue: Ge(t.body) },
		attributes: Ne(h, e)
	};
	return t.trace_id && (c.traceId = t.trace_id), t.span_id && (c.spanId = t.span_id), O(t.trace_flags) || (c.flags = t.trace_flags), c;
}
function Je(t, i, e) {
	return function(t, i, e) {
		return Ci(Ci(Ci(Ci({}, pi({}, t.resourceAttributes)), {}, { "service.name": t.serviceName || "unknown_service" }, t.environment && { "deployment.environment": t.environment }), t.serviceVersion && { "service.version": t.serviceVersion }), {}, {
			"telemetry.sdk.name": i,
			"telemetry.sdk.version": e
		});
	}(t, i, e);
}
function Ye(t, i, e, s) {
	return { resourceLogs: [{
		resource: { attributes: He(i) },
		scopeLogs: [{
			scope: {
				name: e,
				version: s
			},
			logRecords: t
		}]
	}] };
}
var Qe = class {
	constructor(t) {
		this.G = t, this.Z = 0;
	}
	get pending() {
		return !!this.J;
	}
	arm(t) {
		this.clear(), this.Z = Date.now() + t, this.J = Si(() => {
			this.J = void 0, this.G();
		}, t);
	}
	armNoEarlierThan(t) {
		this.J && Date.now() + t <= this.Z || this.arm(t);
	}
	clear() {
		this.J && (clearTimeout(this.J), this.J = void 0);
	}
};
var Xe = class {
	constructor(t, i, e, s, n, r = () => Promise.resolve(), o, l = () => !1) {
		var a;
		this._instance = t, this.Y = i, this.$ = e, this.nl = s, this.sl = n, this.rl = r, this.ll = o, this.al = l, this.X = new Qe(() => this.ul()), this.tt = null, this.cl = 0, this.hl = 0, this.dl = null, this.ct = new gi(), this.ht = 0, this.dt = 1, this.fl = 0, this.vl = 0, this.pl = !1, this.gl = i.maxBufferSize, this.ml = Math.max(null !== (a = i.maxQueueSize) && void 0 !== a ? a : i.maxBufferSize, i.maxBufferSize), this.yl = i.flushIntervalMs, this.bl = i.maxBatchRecordsPerPost, this._l = i.rateCapWindowMs, this.wl = i.maxLogsPerInterval;
	}
	clearQueue() {
		this.hl++, this._instance.setPersistedProperty(f.LogsQueue, []);
	}
	get bt() {
		var t, i;
		return null !== (t = null == (i = this._instance.getPersistedProperty(f.LogsQueue)) ? void 0 : i.length) && void 0 !== t ? t : 0;
	}
	get throttled() {
		return this.ct.isOpen();
	}
	reset() {
		this.X.clear(), this.fl = 0, this.vl = 0, this.pl = !1, this.ht = 0, this.dt = 1, this.ct.reset(), this.bl = this.Y.maxBatchRecordsPerPost;
	}
	onReconnect() {
		this.ht = 0, this.dt = 1, this.ct.isOpen() ? this.kl() && this.At() : this.ul();
	}
	captureLog(t, i) {
		var e;
		if (this._instance.isDisabled) return;
		if (this._instance.optedOut) return;
		if (!(null == t ? void 0 : t.body)) return;
		const s = this.xt(t);
		if (null === s) return;
		if (!s.body) return void this.$.info("Log was rejected in beforeSend function");
		if (!this.Sl()) return;
		const n = { record: Ke(s, null !== (e = null == i ? void 0 : i.context) && void 0 !== e ? e : this.nl(), this.$, null == i ? void 0 : i.occurredAtMs) };
		this.sl(() => this.xl(n));
	}
	xt(t) {
		const i = this.Y.beforeSend;
		if (!i) return t;
		const e = x(i) ? i : [i];
		let s = t;
		for (const t of e) try {
			const i = t(s);
			if (!i) return this.$.info("Log was rejected in beforeSend function"), null;
			s = i;
		} catch (t) {
			return this.$.error("Error in beforeSend function for log:", t), null;
		}
		return s;
	}
	Sl() {
		if (void 0 === this.wl) return !0;
		const t = Date.now(), i = t - this.fl;
		return this._l > i && i >= 0 || (this.fl = t, this.vl = 0, this.pl = !1), this.wl > this.vl ? (this.vl++, !0) : (this.pl || (this.$.warn(`captureLog dropping logs: exceeded ${this.wl} logs per ${this._l}ms`), this.pl = !0), !1);
	}
	flush() {
		var t = this;
		return J(function* () {
			if (!t._instance.isDisabled) return t.tt || (t.tt = t.$l().finally(() => {
				t.tt = null;
			})), t.tt;
		})();
	}
	$l() {
		var t = this;
		return J(function* () {
			var i;
			if (t.X.clear(), t.Cl()) return;
			let e = null !== (i = t._instance.getPersistedProperty(f.LogsQueue)) && void 0 !== i ? i : [];
			if (0 === e.length) return;
			const s = e.length;
			let n = 0;
			for (; e.length > 0 && s > n;) {
				var r, o;
				if (t.Cl()) return;
				const i = t.hl;
				t.cl = 0;
				const s = Math.min(e.length, t.bl), l = e.slice(0, s), a = Ye(l.map((t) => t.record), t.Tl(), null !== (r = t.ll) && void 0 !== r ? r : t._instance.getLibraryId(), t._instance.getLibraryVersion()), h = yield t._instance.Ml(a);
				if (t.hl !== i) return;
				if ("too-large" === h.kind && l.length > 1) t.bl = Math.max(1, Math.floor(l.length / 2)), t.$.warn(`Logs batch of size ${l.length} was too large for the ingestion endpoint, reducing batch size to ${t.bl}`);
				else {
					if (t.ct.record(h), t.X.pending && t.X.arm(Math.max(t.yl, t.ct.remainingMs())), "retry-later" === h.kind) throw h.error;
					if ("too-large" === h.kind ? t.$.warn("Dropping a single log record with batch size 1 — the record is larger than the server cap and cannot be split further.") : "ok" === h.kind && t.Y.maxBatchRecordsPerPost > t.bl && (t.bl = Math.min(t.Y.maxBatchRecordsPerPost, t.bl + 1)), yield t.Il(l.length), e = null !== (o = t._instance.getPersistedProperty(f.LogsQueue)) && void 0 !== o ? o : [], n += l.length, "fatal" === h.kind) throw h.error;
				}
			}
		})();
	}
	Cl() {
		return !!this.al() && (this.kl() && this.clearQueue(), !0);
	}
	Il(t) {
		var i = this;
		return J(function* () {
			var e;
			const s = Math.max(0, t - i.cl), n = null !== (e = i._instance.getPersistedProperty(f.LogsQueue)) && void 0 !== e ? e : [];
			i._instance.setPersistedProperty(f.LogsQueue, n.slice(s)), yield i.rl();
		})();
	}
	Tl() {
		return Je(this.Y, this._instance.getLibraryId(), this._instance.getLibraryVersion());
	}
	xl(t) {
		var i;
		if (this._instance.optedOut) return;
		const e = null !== (i = this._instance.getPersistedProperty(f.LogsQueue)) && void 0 !== i ? i : [];
		this.ml > e.length || (e.shift(), this.cl++, this.$.info("Logs queue is full, dropping oldest record.")), e.push(t), this._instance.setPersistedProperty(f.LogsQueue, e), this.gl > e.length || this.ct.isOpen() ? this.At() : this.ul();
	}
	At() {
		this.X.pending || this.X.arm(Math.max(this.yl, this.ct.remainingMs()));
	}
	$t() {
		return Math.max(function(t, i, e) {
			const s = Math.min(Math.max(0, i - 1), 6), n = t * Math.pow(2, s);
			return Math.round(Math.min(n, Math.max(3e4, t)) * e);
		}(this.yl, this.ht, this.dt), this.ct.remainingMs());
	}
	kl() {
		const t = this._instance.getPersistedProperty(f.LogsQueue);
		return !!t && t.length > 0;
	}
	shutdown(t) {
		var i = this;
		return J(function* () {
			i.X.clear();
			const e = i.flush().catch(() => {});
			void 0 !== t ? yield Ei(e, t) : yield e;
		})();
	}
	flushWithTimeout(t) {
		var i = this;
		return J(function* () {
			const e = i.flush();
			yield Ei(e, t, () => {
				e.catch(() => {});
			});
		})();
	}
	flushInBackground() {
		if (this.dl) return this.dl;
		const t = this.flush().then(() => {
			this.ht = 0, this.dt = 1;
		}, (t) => {
			this.ht++, this.dt = .75 + .5 * Math.random(), this.$.error("PostHog logs flush failed:", t);
		}).finally(() => {
			this.dl === t && (this.dl = null), !this._instance.isDisabled && this.kl() && this.X.armNoEarlierThan(this.$t());
		});
		return this.dl = t, t;
	}
	ul() {
		this.flushInBackground();
	}
};
var Ze = (t, { debugEnabled: i } = {}) => {
	const e = /* @__PURE__ */ new Set(), s = {
		Lt(e, ...s) {
			let n;
			try {
				n = typeof window > "u" ? void 0 : window;
			} catch (t) {
				return;
			}
			n && (v.DEBUG || n.POSTHOG_DEBUG || i) && !O(n.console) && n.console && ("__rrweb_original__" in n.console[e] ? n.console[e].__rrweb_original__ : n.console[e])(t, ...s);
		},
		debug(...t) {
			s.Lt("debug", ...t);
		},
		info(...t) {
			s.Lt("log", ...t);
		},
		warn(...t) {
			s.Lt("warn", ...t);
		},
		error(...t) {
			s.Lt("error", ...t);
		},
		critical(...i) {
			console.error(t, ...i);
		},
		uninitializedWarning(t) {
			e.has(t) || (e.add(t), s.critical(`You must initialize PostHog before calling ${t}`));
		},
		createLogger: (i, e) => Ze(`${t} ${i}`, e)
	};
	return s;
};
var ts = Ze("[PostHog.js]");
var is = (t, i) => ts.createLogger(t, i);
var es = {
	"conversations.js": "sha384-vPCwX1ciXLwXrylTxsr+GNumMHhf3gTQIlBiDykuVMUCQN9+rzZzg59ndPkhN/fa",
	"crisp-chat-integration.js": "sha384-UWw0EiA3Qb0HH95QJ3WRAmKel9hgwbsIhobfwvf9P92fGA7HqnLsjQUUwKymKGdL",
	"dead-clicks-autocapture.js": "sha384-Me4pReTQ5Pup+y6TD+z72xbB69lQ5z1yQD8aERRVe+wiAzWuEIbsgYv/VSBu70zZ",
	"exception-autocapture.js": "sha384-g2tcetDHLAD9SMpEnknFsPs0Q/Qkpi2noUOfuRQoz1eaRzn5+G4CiA7xg2b4AU72",
	"intercom-integration.js": "sha384-JgV1o2eo8h2hNkG/mP/zBuK5CfY9d6XI7ZTwa/Dr1t4IZBPHcNC5zNS7QojRhjfo",
	"lazy-recorder.js": "sha384-vfSBM9REPFj+qwhOxs8ChamrH6y8Snytwo0SoOKFXRHUfjHZgky9S0tsC5yoSwQy",
	"logs.js": "sha384-0Rj1aVDc8ygEY7KeMSAkfoOXxL6jbrY5J+DSmRlbT1tp81OpuX6s/0mZcUqq2TNh",
	"metrics.js": "sha384-oq5GpI89aXW2aq6emsp+5lPLmwSZFUs5veXeNY3iHc4Z413ELKm2DXHM6PDge/J0",
	"network-metrics.js": "sha384-sm8a/LCoMLmbIosavZyUUnsfjOGukVgxYpJflo5tIcQzIjJrn1dN7XhUHoe9nUm8",
	"recorder.js": "sha384-+wcga5UMYmelwK6OuFJiTGN3yIVHapBtIsl5AceOkUudjmy3qn1O57fO7wpoRe4r",
	"surveys.js": "sha384-0bAO8ya2DbvAsI4jfycwPCTGAp34C5zsjxmk8XJXBWxLYxgA/Efwn6fQ2lw7Tj8A",
	"tracing-headers.js": "sha384-FUriKZA0zRisE/FXBSgu27rZNvr/ePBZtd3IekdGEFxniU25BYj16eTV5I2AhtCv",
	"web-vitals-soft-navs.js": "sha384-Sw/GRe8rnBYVa098RzrdwlHtWHvcUnzVR2mcKgnPynphHCTqI8KkVtNDwEOKNTzy",
	"web-vitals-with-attribution-soft-navs.js": "sha384-7d0Zr/cISrM1rHY6ps3VrBhD2aNYtoXKRCH53By4o6XVXp5mbM7AhkKs+VkeWF+h",
	"web-vitals-with-attribution.js": "sha384-1hXZqcAfSS8tMz+e5l3QC2fy5ZcEDfEd3j1EDYhe+lf2ofYGW+4O+tjV09Jqa0Lz",
	"web-vitals.js": "sha384-Fu1K1x2JfyuXBL6pIuIsBYHm4fG5udIQ/nek/pwtS7FDgx+5OZ8B211j8zb3W0Mh",
	"web-experiments.js": "sha384-AQIFEopjDxpLHNgG2N+fVdpA1w4GpC4z+9FKrFtBkpque++qVjjrk2RTPLT9DSHE",
	"webmcp.js": "sha384-AFN/BePwFyFTN4OzMfhMuikgLN9Ws24VEkQT1yVGdQRrK4XMjmrID9h2SU8Zo57i"
};
var ss = /^sha384-[A-Za-z0-9+/]{64}$/;
var ns;
var rs = (t) => {
	var i;
	return (null == t ? void 0 : t.config.require_subresource_integrity) ? t.__loadExternalDependency : null == (i = c.__PosthogExtensions__) ? void 0 : i.loadExternalDependency;
};
var os = "$early_access_features";
var ls = "$active_feature_flags";
var as = "$feature_flag_details";
var hs = "$feature_flag_errors";
var us = "$feature_flag_evaluated_at";
var cs = "$feature_flag_request_id";
var ds = "$minimal_flag_called_events";
var vs = "$enabled_feature_flags";
var fs = "$stored_group_properties";
var ps = "$stored_person_properties";
var _s = "$flag_call_reported";
var gs = "$flag_call_reported_session_id";
var ms = "$feature_flag_payloads";
var ys = "$override_feature_flags";
var bs = "$override_feature_flag_payloads";
var ws = "visibilitychange";
var $s = "$web_vitals_enabled_server_side";
var Ss = "$web_vitals_allowed_metrics";
var Es = "$exception_capture_enabled_server_side";
var ks = (t) => {
	try {
		return JSON.parse(t());
	} catch (t) {
		return null;
	}
};
var xs = (t, i, e, s) => {
	const n = s.ph_load_toolbar || s.ph_load_editor;
	"function" == typeof n ? n(t, i) : e.warn("No toolbar load function found");
};
var Ts = (i, e, n, r, o) => {
	var l;
	const a = t;
	if (!a || (null == s ? void 0 : s.getElementById("__POSTHOG_TOOLBAR__"))) return !1;
	a.localStorage.setItem("_postHogToolbarParams", JSON.stringify(Ci(Ci({}, i), {}, { source: void 0 })));
	const h = null !== (l = a.ph_toolbar_state) && void 0 !== l ? l : 0;
	if (2 === h) xs(i, e, n, a);
	else if (0 === h) {
		a.ph_toolbar_state = 1, r((t) => {
			if (t) return n.error("Failed to load the toolbar", t), void (a.ph_toolbar_state = 0);
			a.ph_toolbar_state = 2, xs(i, e, n, a);
		});
		let t = null == s ? void 0 : s.body;
		o(() => {
			(1 !== a.ph_toolbar_state || t && t !== (null == s ? void 0 : s.body)) && (t = null == s ? void 0 : s.body, a.ph_toolbar_state = 0, Ts(i, e, n, r, () => {}));
		});
	}
	return !0;
};
var Ps = is("[ExternalScriptsLoader]");
var Cs = (t) => {
	const i = null == s ? void 0 : s.querySelectorAll("script");
	if (i) {
		for (let e = 0; i.length > e; e++) if (i[e].src === t || i[e].getAttribute("src") === t) return i[e];
	}
};
var Os = (t, i, e) => {
	e ? Ps.critical(i) : Ps.warn(i), t(i);
};
var Rs = (t, i, e, n) => {
	if (t.config.disable_external_dependency_loading) return Ps.warn(`${i} was requested but loading of external scripts is disabled.`), e("Loading of external scripts is disabled");
	const r = () => {
		if (s?.removeEventListener("DOMContentLoaded", r), t.config.disable_external_dependency_loading) return e("Loading of external scripts is disabled");
		if (!s) return e("document not found");
		let l = s.createElement("script");
		if (l.type = "text/javascript", l.crossOrigin = "anonymous", n && (l.integrity = n), l.src = i, l.onload = (t) => {
			l.__posthog_loading_callback_fired = !0, e(void 0, t);
		}, l.onerror = (t) => {
			l.__posthog_loading_error = t, e(t);
		}, t.config.prepare_external_dependency_script && (l = t.config.prepare_external_dependency_script(l)), !l) return e("prepare_external_dependency_script returned null");
		if (n && (!l.src || l.integrity !== n || "anonymous" !== l.crossOrigin)) return Os(e, `prepare_external_dependency_script must keep src, integrity and crossOrigin 'anonymous' for ${i}`, !0);
		if (t.config.disable_external_dependency_loading) return e("Loading of external scripts is disabled");
		const a = Cs(l.src);
		if (a) {
			if (a.integrity !== l.integrity || a.crossOrigin !== l.crossOrigin || a.nonce !== l.nonce) return e("Existing script conflicts with prepared script policy");
			if (a.__posthog_loading_callback_fired) return e();
			const t = a.__posthog_loading_error;
			return t ? e(t) : (a.addEventListener("load", (t) => {
				a.__posthog_loading_callback_fired = !0, e(void 0, t);
			}), void a.addEventListener("error", (t) => {
				a.__posthog_loading_error = t, e(t);
			}));
		}
		if (!s.body) return o();
		if ("head" === t.config.external_scripts_inject_target) s.head.appendChild(l);
		else {
			const t = s.querySelectorAll("body > script");
			var h;
			t.length > 0 ? null == (h = t[0].parentNode) || h.insertBefore(l, t[0]) : s.body.appendChild(l);
		}
	}, o = () => {
		s?.addEventListener("DOMContentLoaded", r);
	};
	!s || s.body || Cs(i) ? r() : o();
};
var Is = {};
var Fs = (t, i) => {
	let e = `/static/${i}.js?v=${t.version}`;
	return "toolbar" === i && (e = `${e}&t=${((t = Date.now()) => {
		const i = 3e5;
		return Math.floor(t / i) * i;
	})()}`), t.requestRouter.endpointFor("assets", e);
};
c.__PosthogExtensions__ = c.__PosthogExtensions__ || {};
var As = (t, i, e) => {
	if (t.config.require_subresource_integrity) {
		if ("remote-config" === i || "toolbar" === i) return Os(e, `${i} can't be integrity-verified, so it is not loaded with require_subresource_integrity`);
		if (!s || !("integrity" in s.createElement("script"))) return Os(e, "This browser does not support Subresource Integrity", !0);
		const n = `${i}.js`, r = es[n];
		return R(r) && ss.test(r) ? void Rs(t, t.requestRouter.endpointFor("assets", `/static/${t.version}/${n}`), e, r) : Os(e, `No integrity hash for ${n}`, !0);
	}
	if ("remote-config" === i) {
		Rs(t, t.requestRouter.endpointFor("assets", `/array/${t.config.token}/config.js`), e);
		return;
	}
	const n = t.config.strict_script_versioning;
	if (n) {
		const s = t.requestRouter.endpointFor("assets", `/static/${t.version}/${i}.js`), r = Is[s];
		if ("fallback" === n && r) {
			if (Cs(r)) return void Rs(t, r, e);
			delete Is[s];
		}
		Rs(t, s, "fallback" === n ? (n, r) => {
			if (n) if ("string" == typeof n) e(n);
			else {
				var o;
				const n = Fs(t, i);
				Is[s] = n;
				const r = Cs(s);
				null == r || null == (o = r.parentNode) || o.removeChild(r), Rs(t, n, e);
			}
			else e(void 0, r);
		} : e);
		return;
	}
	Rs(t, Fs(t, i), e);
};
ns = As, c.__PosthogExtensions__.loadExternalDependency = As, c.__PosthogExtensions__.loadSiteApp = (t, i, e) => {
	if (t.config.require_subresource_integrity) return Os(e, `Site apps can't be integrity-verified, so ${i} is not loaded with require_subresource_integrity`);
	Rs(t, t.requestRouter.endpointFor("api", i), e);
}, v.DEBUG = !1, v.LIB_VERSION = "1.467.5", v.LIB_NAME = "web";
var Ms = v;
function js(t, i) {
	let e = `$survey_${i}/${t.id}`;
	return t.current_iteration && t.current_iteration > 0 && (e = `$survey_${i}/${t.id}/${t.current_iteration}`), e;
}
function Ds(t) {
	var i;
	return !!(null == (i = t.conditions) || null == (i = i.events) || null == (i = i.values) ? void 0 : i.length);
}
var Ns = (t, i) => {
	const e = t[i];
	if ("*" === e) return {
		length: 1,
		min: 0,
		max: Infinity
	};
	if ("+" === e) return {
		length: 1,
		min: 1,
		max: Infinity
	};
	if ("?" === e) return {
		length: 1,
		min: 0,
		max: 1
	};
	if ("{" !== e) return null;
	const s = /^\{(\d+)(,(\d*))?\}/.exec(t.slice(i));
	if (!s) return null;
	const n = Number(s[1]), r = s[2] ? "" === s[3] ? Infinity : Number(s[3]) : n;
	return {
		length: s[0].length,
		min: n,
		max: r
	};
};
var Ls = (t) => ({
	atoms: [],
	variable: !1,
	complex: !1,
	flags: t
});
var Bs = /^\(\?([ims]*)(?:-([ims]*))?:/;
var Us = (t, i, e) => ["i", "s"].filter((s) => 0 > e.indexOf(s) && (t + i).indexOf(s) >= 0).join("");
var zs = {
	n: "\n",
	r: "\r",
	t: "	",
	f: "\f",
	v: "\v"
};
var Hs = (t, i) => i ? [t, t.toUpperCase()] : [t];
var qs = (t) => {
	if (t.complex) return !1;
	const i = t.flags.indexOf("i") >= 0, e = ((t, i) => {
		const e = {
			delimiterPositions: Object.create(null),
			optionalLiterals: Object.create(null),
			literalsBySpelling: Object.create(null),
			nonLiteralSources: [],
			variableTermsBefore: [],
			variableTerms: 0
		}, s = Object.create(null);
		return t.atoms.forEach((t, n) => {
			var r;
			e.variableTermsBefore.push(e.variableTerms), t.max > t.min && e.variableTerms++;
			const o = t.literal;
			void 0 !== o ? (((t) => void 0 !== t.literal && t.min === t.max && t.min > 0)(t) ? ((r = e.delimiterPositions)[o] || (r[o] = [])).push(n) : e.optionalLiterals[o] = !0, Hs(o, i).forEach((t) => {
				const i = e.literalsBySpelling[t];
				e.literalsBySpelling[t] = void 0 === i || i === o ? o : null;
			})) : t.zeroWidth || s[t.source] || (s[t.source] = !0, e.nonLiteralSources.push(t.source));
		}), e;
	})(t, i), s = Object.keys(e.delimiterPositions);
	if (0 === s.length || e.nonLiteralSources.length * s.length > 1e4) return !1;
	const n = (r = t.flags, e.nonLiteralSources.map((t) => {
		try {
			return new RegExp(`^(?:${t})$`, r);
		} catch (t) {
			return /[^]/;
		}
	}));
	var r;
	return s.some((t) => ((t, i, e, s) => !i.optionalLiterals[t] && Hs(t, e).every((e) => i.literalsBySpelling[e] === t) && !s.some((i) => i.test(t)))(t, e, i, n) && ((t, i) => {
		const e = i.variableTermsBefore;
		for (let s = 0; t.length > s; s++) if ((t.length > s + 1 ? e[t[s + 1]] : i.variableTerms + e[t[0]]) - e[t[s]] > 1) return !1;
		return !0;
	})(e.delimiterPositions[t], e));
};
var Ws = "invalid";
var Vs = "unsafe";
var Gs = /* @__PURE__ */ new Map();
var Ks = /* @__PURE__ */ new Set();
var Js = (t) => {
	if ("string" != typeof t) return Ws;
	const i = Gs.get(t);
	if (void 0 !== i) return i;
	let e;
	try {
		e = new RegExp(t);
	} catch (t) {
		e = Ws;
	}
	return e !== Ws && ((t) => {
		const i = [Ls("")];
		let e, s, n = !1;
		for (let a = 0; t.length > a; a++) {
			const h = t[a], u = e, c = s, d = n && "?" === h;
			e = void 0, s = void 0, n = !1;
			const v = i[i.length - 1];
			if (d) continue;
			const f = u || c ? Ns(t, a) : null;
			if (f) {
				if (u && f.max > 1 && u.variable && !qs(u)) return !0;
				c && (c.min *= f.min, c.max *= f.max), v.variable || (v.variable = f.max > f.min), a += f.length - 1, n = !0;
				continue;
			}
			let p;
			if ("\\" === h) {
				var r, o;
				const i = null !== (r = t[a + 1]) && void 0 !== r ? r : "";
				a++, /[uxckpP0-9]/.test(i) ? (v.complex = !0, p = {
					source: "[^]",
					min: 1,
					max: 1
				}) : p = "b" === i || "B" === i ? {
					source: "",
					zeroWidth: !0,
					min: 1,
					max: 1
				} : /[dDwWsS]/.test(i) ? {
					source: `\\${i}`,
					min: 1,
					max: 1
				} : {
					source: `\\${i}`,
					literal: null !== (o = zs[i]) && void 0 !== o ? o : i,
					min: 1,
					max: 1
				};
			} else if ("[" === h) {
				const i = a;
				for (a++; t.length > a && "]" !== t[a]; a++) "\\" === t[a] && a++;
				p = {
					source: t.slice(i, a + 1),
					min: 1,
					max: 1
				};
			} else if ("(" === h) {
				const e = Ls(v.flags);
				if ("?" === t[a + 1]) {
					const i = t.slice(a), s = /^\(\?(?::|=|!|<=|<!|<[^>]*>)/.exec(i), n = s ? null : Bs.exec(i);
					if (s) a += s[0].length - 1, e.complex = /^\(\?<?[=!]/.test(s[0]);
					else if (n) {
						var l;
						a += n[0].length - 1, e.complex = !0, e.flags = Us(v.flags, n[1], null !== (l = n[2]) && void 0 !== l ? l : "");
					} else a++, e.complex = !0;
				}
				i.push(e);
			} else if (")" === h) {
				if (i.length > 1) {
					const t = i.pop(), s = i[i.length - 1];
					s.variable || (s.variable = t.variable), s.complex = !0, e = t;
				}
			} else "|" === h ? v.complex = !0 : p = "^" === h || "$" === h ? {
				source: "",
				zeroWidth: !0,
				min: 1,
				max: 1
			} : "." === h ? {
				source: ".",
				min: 1,
				max: 1
			} : {
				source: h,
				literal: h,
				min: 1,
				max: 1
			};
			p && (v.atoms.push(p), s = p);
		}
		return !1;
	})(t) && (e = Vs, !Ks.has(t) && 100 > Ks.size && (Ks.add(t), ((t) => {
		try {
			let i = "u" > typeof console ? console.warn : void 0;
			for (; "function" == typeof i && "__rrweb_original__" in i;) i = i.__rrweb_original__;
			"function" == typeof i && i.call(console, "[PostHog]", `Ignoring regex "${t}": a repeated group containing repetition can stall matching, so filters using it never match.`);
		} catch (t) {}
	})(t))), 100 > Gs.size || Gs.clear(), Gs.set(t, e), e;
};
var Ys = (t) => Js(t) === Vs;
var Qs = (t, i) => {
	const e = Js(i);
	if (e === Ws || e === Vs) return !1;
	try {
		return e.test(t);
	} catch (t) {
		return !1;
	}
};
var Xs = (t) => t.toLowerCase();
var Zs = {
	exact: (t, i) => i.some((i) => t.some((t) => i === t)),
	is_not: (t, i) => i.every((i) => t.every((t) => i !== t)),
	regex: (t, i) => i.some((i) => t.some((t) => Qs(i, t))),
	not_regex: (t, i) => !t.some(Ys) && i.every((i) => t.every((t) => !Qs(i, t))),
	icontains: (t, i) => i.map(Xs).some((i) => t.map(Xs).some((t) => i.includes(t))),
	not_icontains: (t, i) => i.map(Xs).every((i) => t.map(Xs).every((t) => !i.includes(t))),
	gt: (t, i) => i.some((i) => {
		const e = parseFloat(i);
		return !isNaN(e) && t.some((t) => e > parseFloat(t));
	}),
	lt: (t, i) => i.some((i) => {
		const e = parseFloat(i);
		return !isNaN(e) && t.some((t) => e < parseFloat(t));
	})
};
function tn(t, i) {
	return !t || Object.entries(t).every(([t, e]) => {
		const s = null == i ? void 0 : i[t];
		if (null == s) return !1;
		const n = Zs[e.operator];
		return !!n && n(e.values.map(String), [String(s)]);
	});
}
var en = "$error_tracking_suppression_rules";
var sn = "$error_tracking_capture_extension_exceptions";
var nn = "webkit-masked-url:";
var rn = [{
	value: "isolatedAPI.contexts.topHostname",
	exact: !1
}, {
	value: "No response from target",
	exact: !0
}];
var on = [
	"chrome-extension://",
	"moz-extension://",
	"safari-extension:",
	"safari-web-extension:",
	nn
];
var ln = ["__firefox__", "__gCrWeb"];
function an() {
	return new ji([
		new se(),
		new ve(),
		new re(),
		new ne(),
		new ce(),
		new ue(),
		new le(),
		new de()
	], function(t, ...i) {
		return (e, s = 0) => {
			const n = [], r = e.split("\n"), o = Math.min(r.length, s + 1e3), l = [];
			for (let e = s; o > e; e++) {
				const s = r[e];
				if (s.length > 1024) continue;
				const o = Ji.test(s) ? s.replace(Ji, "$1") : s;
				if (!o.match(/\S*Error: /)) {
					for (const e of i) {
						const i = e(o, t);
						if (i) {
							n.push(i);
							const t = Qi(n);
							if (t) {
								for (let i = l.length - 1; i >= 0; i--) {
									const e = l[i];
									if (t.start >= e.start + e.length) break;
									l.pop();
								}
								l.push(t);
							}
							break;
						}
					}
					if (ie(n, l) >= 50) break;
				}
			}
			const a = [...l].sort((t, i) => i.start - t.start), h = a[a.length - 1];
			if (h) {
				const t = Zi(n, h);
				n.splice(h.start - t, t);
				for (const i of a) i.start -= t;
			}
			for (const t of a) Xi(n, t);
			return l.some((t) => 0 === t.start && n.length === t.length) && function(t) {
				const i = t.map((t) => `${t.function}|${t.filename}|${t.lineno}|${t.colno}|${t.module}`);
				let e = 0;
				for (let t = 1; i.length > t; t++) ee(i, t, e) && (e = t);
				t.push(...t.splice(0, e));
			}(n), function(t) {
				if (!t.length) return [];
				const i = Array.from(t);
				return i.reverse(), i.slice(0, 50).map((t) => {
					return Ci(Ci({}, t), {}, {
						filename: t.filename || (e = i, e[e.length - 1] || {}).filename,
						function: t.function || "?"
					});
					var e;
				});
			}(n);
		};
	}("web:javascript", Wi, Ki));
}
var hn = (t) => z(t) && ("RangeError" === t.name && 0 === t.message.indexOf("Maximum call stack size exceeded") || "InternalError" === t.name && "too much recursion" === t.message);
function un(t, i, e, s) {
	try {
		if (!R(i) || 0 === i.trim().length) return void s.warn("Ignoring exception step because message must be a non-empty string");
		const { sanitizedProperties: n, droppedKeys: r } = function(t) {
			if (!t) return {
				sanitizedProperties: {},
				droppedKeys: []
			};
			const i = [];
			return {
				sanitizedProperties: Object.keys(t).reduce((e, s) => _e.has(s) ? (i.push(s), e) : (e[s] = t[s], e), {}),
				droppedKeys: i
			};
		}(P(e) ? Ci({}, e) : {});
		r.length > 0 && s.warn("Ignoring reserved exception step fields", { droppedKeys: r }), t.add(Ci({
			[fe]: i,
			[pe]: (/* @__PURE__ */ new Date()).toISOString()
		}, n));
	} catch (t) {
		s.error("Failed to add exception step. Ignoring breadcrumb.", t);
	}
}
function cn(t, i, e, s) {
	let n = t;
	if (i && A(t.$exception_steps)) try {
		const e = i.getAttachable();
		e.length > 0 && (n = Ci(Ci({}, t), {}, { $exception_steps: e }));
	} catch (t) {
		e.error("Failed to read buffered exception steps. Capturing exception without steps.", t);
	}
	if (!(null == s ? void 0 : s.hasExplicitRelease)) {
		if (null == s ? void 0 : s.configuredRelease) return Ci(Ci({}, n), s.configuredRelease);
		const t = function() {
			if ("u" > typeof process) {
				var t;
				const i = null == (t = process.env.POSTHOG_RELEASE_ID) ? void 0 : t.trim();
				if (i) return i;
			}
			const i = globalThis._posthogReleaseId;
			return "string" == typeof i && i.length > 0 ? i : void 0;
		}();
		if (t) return Ci(Ci({}, n), {}, { $release_id: t });
	}
	return n;
}
var dn = "$session_recording_remote_config";
var vn = "$replay_sample_rate";
var fn = "$session_is_sampled";
var pn = "$sdk_debug_replay_event_trigger_status";
var _n = "$sdk_debug_replay_linked_flag_trigger_status";
var gn = "$sdk_debug_replay_matched_recording_trigger_groups";
var mn = "$sdk_debug_replay_pending_trigger_conditions";
var yn = "$sdk_debug_replay_remote_trigger_matching_config";
var bn = "$sdk_debug_replay_trigger_groups_count";
var wn = "$sdk_debug_replay_url_trigger_status";
function $n(t) {
	return "ph_replay_pending_buffer_" + JSON.stringify([t.persistence_name || t.token, t.token]);
}
var Sn = "disabled";
var En = "lazy_loading";
var kn = "$surveys";
var xn = "$surveys_loaded_at";
var Tn = "PostHog loadExternalDependency extension not found.";
var Pn = "$surveys_activated";
var Cn = "$surveys_activated_session";
var On = "$surveys_activated_timestamps";
var Rn = "distinct_id";
var In = "$device_id";
var Fn = "$device_model";
var An = "__alias";
var Mn = "$fbc_persistence";
var jn = "$fbp_persistence";
var Dn = "__timers";
var Nn = "$heatmaps_enabled_server_side";
var Ln = "$heatmaps_url_allowlist";
var Bn = "$dead_clicks_enabled_server_side";
var Un = "$product_tours_enabled_server_side";
var zn = "$logs_capture_enabled_server_side";
var Hn = "$sesid";
var qn = "$sess_rec_flush_size";
var Wn = "$groups";
var Vn = "ph_product_tours";
var Gn = "$product_tours_activated";
var Kn = "$product_tours_activated_session";
var Jn = "$user_state";
var Yn = "$client_session_props";
var Qn = "$capture_rate_limit";
var Xn = "$initial_campaign_params";
var Zn = "$initial_referrer_info";
var tr = "$initial_person_info";
var ir = "$epp";
var er = "$posthog_cookieless";
var sr = "$cookieless_mode";
var nr = "$sdk_debug_extensions_init_method";
var rr = "$sdk_debug_extensions_init_time_ms";
var or = "$sdk_debug_recording_script_not_loaded";
var lr = "$sdk_debug_replay_stale_config";
var ar = "anonymous";
var hr = "identified";
var ur = "identified_only";
var cr = "beforeunload";
var dr = "$pageview";
var vr = "$pageleave";
var fr = "$identify";
var pr = "$groupidentify";
function _r(t, i) {
	x(t) && t.forEach(i);
}
function gr(t, i) {
	if (!A(t)) if (x(t)) t.forEach(i);
	else if (((t) => t instanceof FormData)(t)) t.forEach((t, e) => i(t, e));
	else for (const e in t) E.call(t, e) && i(t[e], e);
}
var mr = function(t, ...i) {
	for (const e of i) for (const i in e) void 0 !== e[i] && (t[i] = e[i]);
	return t;
};
function yr(t) {
	const i = Object.keys(t);
	let e = i.length;
	const s = new Array(e);
	for (; e--;) s[e] = [i[e], t[i[e]]];
	return s;
}
var br = function(t) {
	return function(...i) {
		try {
			return t.apply(this, i);
		} catch (t) {
			ts.critical("Implementation error. Please turn on debug mode and open a ticket on https://app.posthog.com/home#panel=support%3Asupport%3A."), ts.critical(t);
		}
	};
};
var wr = function(t) {
	const i = {};
	return gr(t, function(t, e) {
		(R(t) && t.length > 0 || M(t)) && (i[e] = t);
	}), i;
};
function $r(t) {
	const i = Ci({}, t);
	for (const e of [
		"name",
		"message",
		"stack",
		"cause",
		"errors"
	]) try {
		e in t && (i[e] = t[e]);
	} catch (t) {}
	return i;
}
var Sr = [
	"herokuapp.com",
	"vercel.app",
	"netlify.app"
];
function Er(t) {
	const i = null == t ? void 0 : t.hostname;
	if (!R(i)) return !1;
	const e = i.split(".").slice(-2).join(".");
	for (const t of Sr) if (e === t) return !1;
	return !0;
}
function kr(t, i, e, s) {
	const { capture: n = !1, passive: r = !0 } = null != s ? s : {};
	t?.addEventListener(i, e, {
		capture: n,
		passive: r
	});
}
function xr(t) {
	return "ph_toolbar_internal" === t.name;
}
var Tr = (t) => {
	if (s) {
		try {
			const i = t + "=", e = s.cookie.split(";").filter((t) => t.length);
			for (let t = 0; e.length > t; t++) {
				let s = e[t];
				for (; " " == s.charAt(0);) s = s.substring(1, s.length);
				if (0 === s.indexOf(i)) return decodeURIComponent(s.substring(i.length, s.length));
			}
		} catch (t) {}
		return null;
	}
};
var Pr = class t {
	constructor(t) {
		if (this.bytes = t, 16 !== t.length) throw new TypeError("not 128-bit length");
	}
	static fromFieldsV7(i, e, s, n) {
		if (!Number.isInteger(i) || !Number.isInteger(e) || !Number.isInteger(s) || !Number.isInteger(n) || 0 > i || 0 > e || 0 > s || 0 > n || i > 0xffffffffffff || e > 4095 || s > 1073741823 || n > 4294967295) throw new RangeError("invalid field value");
		const r = /* @__PURE__ */ new Uint8Array(16);
		return r[0] = i / Math.pow(2, 40), r[1] = i / Math.pow(2, 32), r[2] = i / Math.pow(2, 24), r[3] = i / Math.pow(2, 16), r[4] = i / 256, r[5] = i, r[6] = 112 | e >>> 8, r[7] = e, r[8] = 128 | s >>> 24, r[9] = s >>> 16, r[10] = s >>> 8, r[11] = s, r[12] = n >>> 24, r[13] = n >>> 16, r[14] = n >>> 8, r[15] = n, new t(r);
	}
	toString() {
		let t = "";
		for (let i = 0; this.bytes.length > i; i++) t = t + (this.bytes[i] >>> 4).toString(16) + (15 & this.bytes[i]).toString(16), 3 !== i && 5 !== i && 7 !== i && 9 !== i || (t += "-");
		if (36 !== t.length) throw new Error("Invalid UUIDv7 was generated");
		return t;
	}
	clone() {
		return new t(this.bytes.slice(0));
	}
	equals(t) {
		return 0 === this.compareTo(t);
	}
	compareTo(t) {
		for (let i = 0; 16 > i; i++) {
			const e = this.bytes[i] - t.bytes[i];
			if (0 !== e) return Math.sign(e);
		}
		return 0;
	}
};
var Cr = class {
	generate() {
		const t = this.generateOrAbort();
		if (!O(t)) return t;
		{
			this.we = 0;
			const t = this.generateOrAbort();
			if (O(t)) throw new Error("Could not generate UUID after timestamp reset");
			return t;
		}
	}
	generateOrAbort() {
		const t = (() => {
			const t = Date.now();
			return M(t) && isFinite(t) ? Math.min(Math.max(Math.floor(t), 0), 0xffffffffffff) : 0;
		})();
		if (t > this.we) this.we = t, this.ke();
		else {
			if (this.we >= t + 1e4) return;
			this._e++, this._e > 4398046511103 && (this.we++, this.ke());
		}
		return Pr.fromFieldsV7(this.we, Math.trunc(this._e / Math.pow(2, 30)), this._e & Math.pow(2, 30) - 1, this.Se.nextUint32());
	}
	ke() {
		this._e = 1024 * this.Se.nextUint32() + (1023 & this.Se.nextUint32());
	}
	constructor() {
		this.we = 0, this._e = 0, this.Se = new Ir();
	}
};
var Or = (t) => {
	if ("u" > typeof UUIDV7_DENY_WEAK_RNG && UUIDV7_DENY_WEAK_RNG) throw new Error("no cryptographically strong RNG available");
	for (let i = 0; t.length > i; i++) t[i] = 65536 * Math.trunc(65536 * Math.random()) + Math.trunc(65536 * Math.random());
	return t;
};
var Rr;
var Ir = class {
	nextUint32() {
		var t;
		return this.xe.length > this.Me || ((null !== (t = Rr) && void 0 !== t ? t : Rr = "u" > typeof window && !O(window.crypto) && crypto.getRandomValues ? (t) => {
			try {
				return crypto.getRandomValues(t);
			} catch (i) {
				return Or(t);
			}
		} : Or)(this.xe), this.Me = 0), this.xe[this.Me++];
	}
	constructor() {
		this.xe = /* @__PURE__ */ new Uint32Array(8), this.Me = Infinity;
	}
};
var Fr;
var Ar = () => Mr().toString();
var Mr = () => (Fr || (Fr = new Cr())).generate();
var jr = "";
var Dr = /[a-z0-9][a-z0-9-]+\.[a-z]{2,}$/i;
var Nr = null;
var Lr = {
	Ce() {
		if (!F(Nr)) return Nr;
		if (Nr = !1, s) try {
			const t = `__ph_cookie_support_${Ar()}`;
			Lr.Te(t, "xyz"), Nr = "\"xyz\"" === Tr(t), Lr.Ae(t);
		} catch (t) {
			Nr = !1;
		}
		return Nr;
	},
	Re(t) {
		ts.error("cookieStore error: " + t);
	},
	Ie: Tr,
	$e(t) {
		let i;
		try {
			i = JSON.parse(Lr.Ie(t)) || {};
		} catch (t) {}
		return i;
	},
	Te(t, i, e, n, r) {
		if (!s) return !1;
		try {
			let o = "", l = "";
			const a = function(t, i) {
				if (i) {
					let i = function(t, i = s) {
						if (jr) return jr;
						if (!i) return "";
						if (["localhost", "127.0.0.1"].includes(t)) return "";
						const e = t.split(".");
						let n = Math.min(e.length, 8);
						const r = "dmn_chk_" + Ar();
						for (; !jr && n--;) {
							const t = e.slice(n).join("."), s = r + "=1;domain=." + t + ";path=/";
							i.cookie = s + ";max-age=3", i.cookie.includes(r) && (i.cookie = s + ";max-age=0", jr = t);
						}
						return jr;
					}(t);
					if (!i) {
						const e = ((t) => {
							const i = t.match(Dr);
							return i ? i[0] : "";
						})(t);
						e !== i && ts.info("Warning: cookie subdomain discovery mismatch", e, i), i = e;
					}
					return i ? "; domain=." + i : "";
				}
				return "";
			}(s.location.hostname, n);
			if (e) {
				const t = /* @__PURE__ */ new Date();
				t.setTime(t.getTime() + 864e5 * e), o = "; expires=" + t.toUTCString();
			}
			r && (l = "; secure");
			const h = t + "=" + encodeURIComponent(JSON.stringify(i)) + o + "; SameSite=Lax; path=/" + a + l;
			return h.length > 3686.4 && ts.warn("cookieStore warning: large cookie, len=" + h.length), s.cookie = h, !0;
		} catch (t) {
			return !1;
		}
	},
	Ae(t, i) {
		if ((null == s ? void 0 : s.cookie) && (!i || !F(Tr(t)))) try {
			Lr.Te(t, "", -1, i);
		} catch (t) {
			return;
		}
	}
};
var Br = null;
var Ur = {
	Ce() {
		if (!F(Br)) return Br;
		let i = !0;
		if (O(t)) i = !1;
		else try {
			const t = "__mplssupport__";
			Ur.Te(t, "xyz"), "\"xyz\"" !== Ur.Ie(t) && (i = !1), Ur.Ae(t);
		} catch (t) {
			i = !1;
		}
		return i || ts.error("localStorage unsupported; falling back to cookie store"), Br = i, i;
	},
	Re(t) {
		ts.error("localStorage error: " + t);
	},
	Ie(i) {
		try {
			return null == t ? void 0 : t.localStorage.getItem(i);
		} catch (t) {
			Ur.Re(t);
		}
		return null;
	},
	$e(t) {
		try {
			return JSON.parse(Ur.Ie(t)) || {};
		} catch (t) {}
		return null;
	},
	Te(i, e) {
		try {
			return t?.localStorage.setItem(i, JSON.stringify(e)), !0;
		} catch (t) {
			Ur.Re(t);
		}
		return !1;
	},
	Ae(i) {
		try {
			t?.localStorage.removeItem(i);
		} catch (t) {
			Ur.Re(t);
		}
	}
};
var zr = [
	ps,
	ls,
	vs,
	as,
	ms,
	cs,
	us,
	hs,
	_s
];
var Hr = [
	In,
	Rn,
	Hn,
	fn,
	ir,
	tr,
	Mn,
	Jn
];
var qr = (t) => t + "_cpm";
var Wr = [
	"__proto__",
	"constructor",
	"prototype"
];
var Vr = (t) => {
	if (!P(t)) return {};
	const i = {};
	return Object.keys(t).forEach((e) => {
		-1 === Wr.indexOf(e) && (i[e] = t[e]);
	}), i;
};
var Gr = (t, i = []) => {
	const e = {};
	return [...Hr, ...i].forEach((i) => {
		const s = t[i];
		O(s) || F(s) || "" === s || (e[i] = s);
	}), e;
};
var Kr = (t) => {
	let i = 5381, e = 2166136261;
	for (let s = 0; t.length > s; s++) {
		const n = t.charCodeAt(s);
		i = 33 * i ^ n, e = Math.imul(e ^ n, 16777619);
	}
	return t.length.toString(36) + "." + (i >>> 0).toString(36) + "." + (e >>> 0).toString(36);
};
var Jr = (t, i) => ({
	p: i,
	f: Kr(JSON.stringify(t))
});
var Yr = (t, i) => {
	if (!i) return {
		properties: [],
		isValid: !1
	};
	try {
		const e = Lr.$e(qr(t)), s = (null == e ? void 0 : e.f) === Kr(i) && x(e.p);
		return {
			properties: s ? e.p : [],
			isValid: s
		};
	} catch (t) {
		return {
			properties: [],
			isValid: !1
		};
	}
};
var Qr = (t, i) => i + "|" + (Lr.Ie(qr(t)) || "");
var Xr = {};
var Zr = {
	Ce: () => !0,
	Re(t) {
		ts.error("memoryStorage error: " + t);
	},
	Ie: (t) => t in Xr ? Xr[t] : null,
	$e: (t) => t in Xr ? Xr[t] : null,
	Te: (t, i) => (Xr[t] = i, !0),
	Ae(t) {
		delete Xr[t];
	}
};
var to = null;
function io(i, e, s) {
	try {
		const n = JSON.stringify(e);
		return !(!t || !O(s) && n.length > s || (t.sessionStorage.setItem(i, n), 0));
	} catch (t) {
		return eo.Re(t), !1;
	}
}
var eo = {
	Ce() {
		if (!F(to)) return to;
		if (to = !0, O(t)) to = !1;
		else try {
			const t = "__support__";
			eo.Te(t, "xyz"), "\"xyz\"" !== eo.Ie(t) && (to = !1), eo.Ae(t);
		} catch (t) {
			to = !1;
		}
		return to;
	},
	Re(t) {
		ts.error("sessionStorage error: ", t);
	},
	Ie(i) {
		try {
			return null == t ? void 0 : t.sessionStorage.getItem(i);
		} catch (t) {
			eo.Re(t);
		}
		return null;
	},
	$e(t) {
		try {
			return JSON.parse(eo.Ie(t)) || null;
		} catch (t) {}
		return null;
	},
	Te: (t, i) => io(t, i),
	Ae(i) {
		try {
			t?.sessionStorage.removeItem(i);
		} catch (t) {
			eo.Re(t);
		}
	}
};
var so = "_out_at";
var no = (t, i) => "always" === t.cookieless_mode || "on_reject" === t.cookieless_mode && i.isRejected();
var ro = class {
	constructor(t) {
		this._instance = t;
	}
	get Y() {
		return this._instance.config;
	}
	get consent() {
		return this.Yu() ? 0 : this.Xu;
	}
	isOptedOut() {
		if ("always" === this.Y.cookieless_mode) return !0;
		const t = this.consent;
		return 0 === t || -1 === t && (this.Y.opt_out_capturing_by_default || "on_reject" === this.Y.cookieless_mode);
	}
	isOptedIn() {
		return !this.isOptedOut();
	}
	isExplicitlyOptedOut() {
		return 0 === this.consent;
	}
	isRejected() {
		const t = this.consent;
		return 0 === t || -1 === t && this.Y.opt_out_capturing_by_default;
	}
	optInOut(t) {
		const i = this.tc(this.ec, t ? 1 : 0);
		!t && i && this.tc(this.ec + so, Date.now());
	}
	optedOutAt() {
		const t = Number(this.nc.Ie(this.ec + so));
		return t > 0 ? t : void 0;
	}
	reset() {
		this.nc.Ae(this.ec, this.Y.cross_subdomain_cookie);
	}
	tc(t, i) {
		return this.nc.Te(t, i, this.Y.cookie_expiration, this.Y.cross_subdomain_cookie, this.Y.secure_cookie);
	}
	get ec() {
		const { token: t, opt_out_capturing_cookie_prefix: i, consent_persistence_name: e } = this._instance.config;
		return e || (i ? i + t : "__ph_opt_in_out_" + t);
	}
	get Xu() {
		const t = this.nc.Ie(this.ec);
		return V(t) ? 1 : m(G, t) ? 0 : -1;
	}
	get nc() {
		const t = this.Y.opt_out_capturing_persistence_type, i = "localStorage" === t ? Ur : Lr, e = i.Ce() ? i : Zr;
		if (!this.sc || this.sc !== e) {
			this.sc = e;
			const i = "localStorage" === t ? Lr : Ur;
			i.Ie(this.ec) && (this.sc.Ie(this.ec) || this.optInOut(V(i.Ie(this.ec))), i.Ae(this.ec, this.Y.cross_subdomain_cookie));
		}
		return this.sc;
	}
	Yu() {
		return !!this.Y.respect_dnt && [
			null == e ? void 0 : e.doNotTrack,
			null == e ? void 0 : e.msDoNotTrack,
			c.doNotTrack,
			null == e ? void 0 : e.globalPrivacyControl
		].some((t) => V(t));
	}
};
function oo(t, i) {
	var e;
	const s = null == t || null == (e = t.config) ? void 0 : e.get_current_url;
	if (!T(s)) return i;
	try {
		const t = s(i);
		return R(t) && t ? t : i;
	} catch (t) {
		return ts.error("Error in get_current_url, falling back to window.location.href", t), i;
	}
}
function lo(t) {
	var i;
	return t instanceof Element && ("__POSTHOG_TOOLBAR__" === t.id || !!(null == (i = t.closest) ? void 0 : i.call(t, ".toolbar-global-fade-container")));
}
function ao(t) {
	return !!t && 1 === t.nodeType;
}
function ho(t, i) {
	return !!t && !!t.tagName && t.tagName.toLowerCase() === i.toLowerCase();
}
function uo(t) {
	return !!t && 3 === t.nodeType;
}
function co(t) {
	return !!t && 11 === t.nodeType && ao(t.host);
}
function vo(t) {
	return t ? y(t).split(/\s+/) : [];
}
function fo(t, i) {
	const e = function(t) {
		var i;
		const e = typeof window > "u" ? void 0 : window, s = null == e || null == (i = e.location) ? void 0 : i.href;
		return O(s) ? void 0 : oo(t, s);
	}(i);
	return !!(e && t && t.some((t) => e.match(t)));
}
function po(t) {
	let i = "";
	switch (typeof t.className) {
		case "string":
			i = t.className;
			break;
		case "object":
			i = (t.className && "baseVal" in t.className ? t.className.baseVal : null) || t.getAttribute("class") || "";
			break;
		default: i = "";
	}
	return vo(i);
}
function _o(t) {
	if (t.length > 1e5) return "";
	const i = lt(y(t).split(/(\s+)/).filter((t) => $l(t)).join(""));
	return wl(i) ? "" : i.replace(/[\r\n]/g, " ").replace(/[ ]+/g, " ").substring(0, 255);
}
function go(t) {
	return mo(t, ul());
}
function mo(t, i) {
	return y(fl(t, yo(t, Xo), i));
}
function yo(t, i) {
	const e = [];
	Qo(t) && !i(t) && t.childNodes && t.childNodes.length && gr(t.childNodes, function(t) {
		const s = t.assignedSlot;
		!uo(t) || !t.textContent || s && i(s) || e.push(_o(t.textContent));
	});
	const s = e.join(" ");
	if (s.length > 1e5) return "";
	const n = lt(s);
	return wl(n) ? "" : n === s ? e.join("") : n;
}
function bo(t) {
	var i;
	return O(t.target) ? t.srcElement || null : (null == (i = t.target) ? void 0 : i.shadowRoot) ? t.composedPath()[0] || null : t.target || null;
}
var wo = [
	"a",
	"button",
	"form",
	"input",
	"select",
	"textarea",
	"label"
];
function $o(t, i) {
	const e = t.matches || t.matchesSelector || t.msMatchesSelector || t.mozMatchesSelector || t.webkitMatchesSelector || t.oMatchesSelector;
	try {
		return !!e && e.call(t, i);
	} catch (t) {
		return !1;
	}
}
function So(t, i) {
	if (O(i)) return !0;
	for (const e of t) if (i.some((t) => $o(e, t))) return !0;
	return !1;
}
function Eo(t) {
	const i = t.parentNode;
	return !(!i || !ao(i)) && i;
}
var ko = [".ph-no-autocapture", "[data-ph-no-autocapture]"];
var xo = [
	"next",
	"previous",
	"prev",
	">",
	"<",
	"→",
	"←",
	"›",
	"‹",
	"»",
	"«",
	"▶",
	"◀",
	"❯",
	"❮"
];
var To = (() => [
	...xo,
	"+",
	"-",
	"−",
	"–"
])();
var Po = (() => To.length + 10)();
var Co = [
	"button",
	"a",
	"input",
	"select",
	"textarea",
	"label"
];
var Oo = [
	"button",
	"link",
	"tab",
	"menuitem",
	"option"
];
var Ro = (t, i) => /[a-z0-9]/i.test(i) ? m(To, i) ? new RegExp(`\\b${i}\\b`).test(t) : t.includes(i) : t === i;
var Io = (t) => m(Co, t.tagName.toLowerCase()) || m(Oo, (t.getAttribute("role") || "").toLowerCase());
function Fo(t) {
	return Zo(t) || !0 === Do(t);
}
function Ao(t) {
	let i = "", e = "";
	const s = (t) => {
		ao(t) && Qo(t) && !Fo(t) && (i += ` ${yo(t, Fo)}`, e = e || t.getAttribute("aria-label") || "", gr(t.childNodes, s));
	};
	s(t), i = i.replace(/\s+/g, " "), i = y(fl(t, i, ul())) || y(i.replace(/[0-9][0-9\s-]*/g, " ").replace(/\s+/g, " "));
	const n = ($l(i) ? i : "").toLowerCase();
	return {
		safeText: n,
		ariaLabel: y(t.getAttribute("aria-label") || (n ? "" : e)).toLowerCase()
	};
}
var Mo = [".ph-no-rageclick", ".ph-no-capture"];
var jo = [
	"",
	"text",
	"search",
	"email",
	"password",
	"url",
	"tel",
	"number"
];
function Do(t) {
	var i;
	const e = null == (i = t.getAttribute) || null == (i = i.call(t, "contenteditable")) ? void 0 : i.toLowerCase();
	return "true" === e || "" === e || "plaintext-only" === e || "false" !== e && void 0;
}
function No(t, i = !1) {
	if (t.isContentEditable) return !0;
	const e = /* @__PURE__ */ new Set();
	let s = t;
	for (; s;) {
		if (e.size >= 1e3 || e.has(s)) return !0;
		e.add(s);
		const t = Do(s);
		if (t || !1 === t && i) return t;
		const n = s.assignedSlot || s.parentNode;
		s = co(n) ? n.host : n && ao(n) ? n : null;
	}
	return !1;
}
function Lo(t, i) {
	if (!(typeof window > "u" ? void 0 : window) || Bo(t)) return !1;
	let e, s, n;
	var r, o;
	if (D(i) ? (e = !!i && Mo, s = void 0, n = !1) : (e = null !== (r = null == i ? void 0 : i.css_selector_ignorelist) && void 0 !== r ? r : Mo, s = null == i ? void 0 : i.content_ignorelist, n = null !== (o = null == i ? void 0 : i.ignore_text_selection) && void 0 !== o && o), !1 === e) return !1;
	if (n && function(t) {
		if (!t || !ao(t)) return !1;
		if (ho(t, "textarea")) return !0;
		if (ho(t, "input")) return m(jo, (t.getAttribute("type") || "").toLowerCase());
		const i = t.isContentEditable;
		return D(i) ? i : No(t, !0);
	}(t)) return !1;
	const { targetElementList: l, isComplete: a } = Uo(t, !1);
	return !(!a || s && function(t, { safeText: i, ariaLabel: e }) {
		let s;
		if (!0 === t) s = xo;
		else {
			if (!x(t)) return !1;
			if (t.length > Po) return ts.error(`[PostHog] content_ignorelist array cannot exceed ${Po} items. Use css_selector_ignorelist for more complex matching.`), !1;
			s = t.map((t) => t.toLowerCase());
		}
		return s.some((t) => Ro(i, t) || Ro(e, t));
	}(s, function(t, i) {
		for (const t of i) if (Io(t)) return Ao(t);
		for (const t of i) {
			try {
				var e;
				if ("pointer" !== (null == (e = window) ? void 0 : e.getComputedStyle(t).getPropertyValue("cursor"))) break;
			} catch (t) {
				break;
			}
			const i = Ao(t);
			if (i.safeText || i.ariaLabel) return i;
		}
		return Ao(t);
	}(t, l)) || So(l, e));
}
var Bo = (t) => !t || ho(t, "html") || !ao(t);
var Uo = (t, i) => {
	const e = typeof window > "u" ? void 0 : window;
	if (!e || Bo(t)) return {
		parentIsUsefulElement: !1,
		targetElementList: [],
		isComplete: !1
	};
	let s = !1;
	const n = [t];
	let r = t;
	const o = /* @__PURE__ */ new Set([t]);
	for (; !ho(r, "body");) {
		const t = r.assignedSlot || r.parentNode, l = co(t) ? t.host : t && ao(t) ? t : null;
		if (!l) break;
		if (o.has(l) || o.size >= 1e3) return {
			parentIsUsefulElement: s,
			targetElementList: n,
			isComplete: !1
		};
		if (o.add(l), co(t)) n.push(l), r = l;
		else {
			if (i || wo.indexOf(l.tagName.toLowerCase()) > -1) s = !0;
			else try {
				const t = e.getComputedStyle(l);
				t && "pointer" === t.getPropertyValue("cursor") && (s = !0);
			} catch (t) {}
			n.push(l), r = l;
		}
	}
	return {
		parentIsUsefulElement: s,
		targetElementList: n,
		isComplete: !0
	};
};
function zo(t) {
	const i = /* @__PURE__ */ new Set();
	let e = 0, s = t;
	for (; s;) {
		if (e++ >= 1e3 || i.has(s)) return !0;
		if (i.add(s), Ho(s)) return !0;
		const t = s.assignedSlot || s.parentNode;
		s = co(t) ? t.host : t && ao(t) ? t : null;
	}
	return !1;
}
function Ho(t) {
	const i = po(t);
	return m(i, "ph-sensitive") || m(i, "ph-no-capture");
}
function qo(t, i) {
	var e;
	const s = t.assignedSlot;
	if (s && zo(s)) return !0;
	if (!ao(t)) return !1;
	if (Ho(t)) return !0;
	if (t.shadowRoot && Wo(t.shadowRoot, i)) return !0;
	const n = ho(t, "slot") && (null == (e = t.assignedNodes) ? void 0 : e.call(t)) || [];
	for (let t = 0; n.length > t; t++) {
		const e = n[t];
		if (e && Wo(e, i)) return !0;
	}
	return !1;
}
function Wo(t, i) {
	if (i.has(t)) return !1;
	for (let e = t; e;) {
		const s = i.has(e);
		if (!s && qo(e, i)) return !0;
		e = Vo(e, t, s || i.has(e));
	}
	return i.add(t), !1;
}
function Vo(t, i, e) {
	if (t.firstChild && !e) return t.firstChild;
	for (let e = t; e && e !== i; e = e.parentNode) if (e.nextSibling) return e.nextSibling;
	return null;
}
function Go(t) {
	if (ao(t)) return t;
	if (co(t)) return t.host;
	const i = t.parentNode;
	return co(i) ? i.host : ao(i) ? i : null;
}
function Ko(t, i, e = !1) {
	return Jo(t) ? e ? t : Yo(t) : t.childNodes[i] || Yo(t);
}
function Jo(t) {
	const i = t.nodeType;
	return 3 === i || 4 === i || 7 === i || 8 === i;
}
function Yo(t) {
	let i = t;
	for (; i && !i.nextSibling;) i = i.parentNode;
	return i ? i.nextSibling : null;
}
function Qo(t) {
	if (zo(t)) return !1;
	if (m(po(t), "ph-include")) return !0;
	const i = t.type || "";
	if (R(i)) switch (i.toLowerCase()) {
		case "hidden":
		case "password": return !1;
	}
	const e = t.name || t.id || "";
	return !R(e) || !/^cc|cardnum|ccnum|creditcard|csc|cvc|cvv|exp|pass|pwd|routing|seccode|securitycode|securitynum|socialsec|socsec|ssn/i.test(e.replace(/[^a-zA-Z0-9]/g, ""));
}
function Xo(t) {
	return Zo(t) || No(t);
}
function Zo(t) {
	return ho(t, "input") && ![
		"button",
		"checkbox",
		"submit",
		"reset"
	].includes(t.type) || ho(t, "select") || ho(t, "textarea");
}
var tl = /(^|[^0-9A-Za-z_])([0-9][0-9 -]*[0-9])(?=$|[^0-9A-Za-z_])/g;
var il = [
	16,
	15,
	14,
	13
];
var el = 1e5;
var sl = 1e4;
var nl = 4;
var rl = 4096;
var ol = /* @__PURE__ */ new RegExp("(^|[^0-9])((?!000|666)[0-9]{3}-?(?!00)[0-9]{2}-?(?!0000)[0-9]{4})(?=$|([^0-9]))", "g");
var ll = /[0-9A-Za-z_]/;
var al = 3;
var hl = 2;
var ul = () => ({
	nodes: sl * al,
	length: el * al,
	extraReadingsGranted: !1
});
function cl(t, i, e) {
	const s = [], n = [t];
	let r = 0, o = 0;
	for (; n.length;) {
		if (++o > sl || 0 > --i.nodes || 0 > i.length) return;
		const t = n.pop();
		if (uo(t)) {
			s.push(t.textContent || "");
			const e = s[s.length - 1].length;
			if (r += e, i.length -= e, r > el || 0 > i.length) return;
		} else {
			const s = dl(t, e);
			if (n.length + s.length > Math.min(sl - o, i.nodes)) return;
			for (let t = s.length - 1; t >= 0; t--) n.push(s[t]);
		}
	}
	return s;
}
function dl(t, i) {
	var e;
	const s = t.shadowRoot;
	if (s && (i.hasShadowHost = !0, "light" !== i.mode)) return s.childNodes;
	if ("light" === i.mode) return t.childNodes || [];
	const n = ho(t, "slot") ? null == (e = t.assignedNodes) ? void 0 : e.call(t) : void 0;
	return n && n.length && (i.hasAssignedSlot = !0, "assigned" === i.mode) ? n : t.childNodes || [];
}
function vl(t) {
	for (let i = 0; t.length > i; i++) {
		let e = "";
		for (let s = i; t.length > s && 16 >= e.length + t[s].length; s++) if (e += t[s], it.test(e) && rt(e)) return !0;
	}
	return !1;
}
function fl(t, i, e) {
	const s = lt(i).replace(/[ ]+/g, " ");
	if (!/[0-9]/.test(s)) return s;
	const n = {
		mode: "assigned",
		hasAssignedSlot: !1,
		hasShadowHost: !1
	};
	return pl(cl(t, e, n)) ? "" : ((n.hasAssignedSlot || n.hasShadowHost) && function(t) {
		t.extraReadingsGranted || (t.extraReadingsGranted = !0, t.nodes += sl * al * hl, t.length += el * al * hl);
	}(e), n.hasAssignedSlot && (n.mode = "fallback", pl(cl(t, e, n))) || n.hasShadowHost && (n.mode = "light", pl(cl(t, e, n))) ? "" : s);
}
var pl = (t) => !t || bl(t.join(" ")) || bl(t.join("")) || function(t) {
	const i = [];
	for (let e = 0; t.length >= e; e++) {
		const s = t[e];
		if (!O(s) && /^\s*[0-9]+\s*$/.test(s)) i.push(s.trim());
		else if (O(s) || /\S/.test(s)) {
			if (vl(i)) return !0;
			i.length = 0;
		}
	}
	return !1;
}(t);
function _l(t) {
	return /[%+]/.test(t) ? yl(t.replace(/\+/g, " ")) : t;
}
var gl = "(?:%[89ab][0-9a-f])";
var ml = new RegExp([
	"%[0-7][0-9a-f]",
	`%c[2-9a-f]${gl}`,
	`%d[0-9a-f]${gl}`,
	`%e0%[ab][0-9a-f]${gl}`,
	`%e[1-9a-cef]${gl}{2}`,
	`%ed%[89][0-9a-f]${gl}`,
	`%f0%[9ab][0-9a-f]${gl}{2}`,
	`%f[1-3]${gl}{3}`,
	`%f4%8[0-9a-f]${gl}{2}`
].join("|"), "gi");
function yl(t) {
	return t.replace(ml, decodeURIComponent);
}
function bl(t) {
	return ((t) => lt(t) !== t)(t) || wl(t);
}
function wl(t) {
	let i = t;
	for (let e = 0;; e++) {
		const s = _l(i);
		if (s === i) return !1;
		if (e > 0 && yl(i) !== i && (e >= nl || t.length > rl)) return !0;
		if (at(s)) return !0;
		i = s;
	}
}
function $l(t, i = !0) {
	if (A(t)) return !1;
	if (R(t)) {
		if (i && t.length > 1e5) return !1;
		let e;
		if (t = y(t), e = i ? at(t) || wl(t) : function(t) {
			let i;
			for (tl.lastIndex = 0; i = tl.exec(t);) {
				const t = i[2];
				if (!t) continue;
				const e = t.replace(/[- ]/g, "");
				for (let t = 0; e.length > t; t++) for (const i of il) {
					const s = t + i;
					if (e.length >= s) {
						const i = e.slice(t, s);
						if (it.test(i) && rt(i)) return !0;
					}
				}
			}
			return !1;
		}(t), e) return !1;
		if (i ? nt.test(t) : function(t) {
			let i;
			for (ol.lastIndex = 0; i = ol.exec(t);) {
				const t = i[1], e = i[3];
				if (!(t && e && ll.test(t) && ll.test(e))) return !0;
			}
			return !1;
		}(t)) return !1;
	}
	return !0;
}
function Sl(t) {
	const i = ul();
	let e = mo(t, i);
	return e = fl(t, `${e} ${El(t, i)}`, i).trim(), $l(e) ? e : "";
}
function El(t, i) {
	let e = "";
	return t && t.childNodes && t.childNodes.length && gr(t.childNodes, function(t) {
		var s;
		if (t && "span" === (null == (s = t.tagName) ? void 0 : s.toLowerCase())) try {
			const s = mo(t, i);
			e = `${e} ${s}`.trim(), t.childNodes && t.childNodes.length && (e = `${e} ${El(t, i)}`.trim());
		} catch (t) {
			ts.error("[AutoCapture]", t);
		}
	}), e;
}
function kl(t) {
	return t.replace(/"|\\"/g, "\\\"");
}
function xl(t) {
	const i = t.attr__class;
	if (i) return x(i) ? i : vo(i);
}
var Tl = is("[Dead Clicks]");
var Pl = () => !0;
var Cl = (t) => {
	var i;
	const e = !!(null == (i = t.instance.persistence) ? void 0 : i.get_property(Bn)), s = t.instance.config.capture_dead_clicks;
	return D(s) ? s : !!P(s) || e;
};
var Ol = class {
	get lazyLoadedDeadClicksAutocapture() {
		return this.rc;
	}
	constructor(t, i, e) {
		this.instance = t, this.isEnabled = i, this.onCapture = e, this.startIfEnabledOrStop();
	}
	onRemoteConfig(t) {
		if (!t.ok) return;
		const i = t.config;
		"captureDeadClicks" in i && (this.instance.persistence && this.instance.persistence.register({ [Bn]: i.captureDeadClicks }), this.startIfEnabledOrStop());
	}
	startIfEnabledOrStop() {
		this.isEnabled(this) ? this.oc(() => {
			this.lc();
		}) : this.stop();
	}
	oc(t) {
		var i, e;
		(null == (i = c.__PosthogExtensions__) ? void 0 : i.initDeadClicksAutocapture) ? t() : null == (e = rs(this.instance)) || e(this.instance, "dead-clicks-autocapture", (i) => {
			i ? Tl.error("failed to load script", i) : t();
		});
	}
	lc() {
		var t;
		if (s) {
			if (!this.rc && (null == (t = c.__PosthogExtensions__) ? void 0 : t.initDeadClicksAutocapture)) {
				const t = P(this.instance.config.capture_dead_clicks) ? Ci({}, this.instance.config.capture_dead_clicks) : {};
				t.__onCapture = this.onCapture, this.onCapture && (t.capture_dead_swipes = !1), this.rc = c.__PosthogExtensions__.initDeadClicksAutocapture(this.instance, t), this.rc.start(s), Tl.info("starting...");
			}
		} else Tl.error("`document` not found. Cannot start.");
	}
	stop() {
		this.rc && (this.rc.stop(), this.rc = void 0, Tl.info("stopping..."));
	}
	discardPending() {
		var t, i;
		null == (t = this.rc) || null == (i = t.discardPending) || i.call(t);
	}
};
var Rl = is("[SegmentIntegration]");
function Il(t, i, e = !0) {
	const s = t.config.segment;
	if (!s) return i();
	const { analytics: n, filterProperties: r } = ((t) => T(t.register))(o = s) ? { analytics: o } : o;
	var o;
	(function(t, i, e, s) {
		const n = (i) => {
			const n = () => i.anonymousId() || Ar();
			t.config.get_device_id = n, s && i.id() && (t.register({
				distinct_id: i.id(),
				$device_id: n()
			}), t.persistence.set_property(Jn, hr)), e(s ? void 0 : i.anonymousId() || void 0);
		}, r = i.user();
		"then" in r && T(r.then) ? r.then(n) : n(r);
	})(t, n, (e) => {
		n.register(((t, i, { filterProperties: e } = {}) => {
			"undefined" != typeof Promise && Promise.resolve || Rl.warn("This browser does not have Promise support, and can not use the segment integration");
			const s = (s, n) => {
				if (!n) return s;
				const r = !!i && s.event.anonymousId === i && !s.event.userId;
				r || s.event.userId || s.event.anonymousId === t.get_distinct_id() || (Rl.info("No userId set, resetting PostHog"), t.reset()), r || (i = void 0), s.event.userId && s.event.userId !== t.get_distinct_id() && (Rl.info("UserId set, identifying with PostHog"), t.identify(s.event.userId));
				let o = t.calculateEventProperties(n, s.event.properties);
				if (!A(e)) {
					const t = s.event.properties || {}, i = {};
					for (const e of Object.keys(o)) E.call(t, e) || (i[e] = o[e]);
					const n = ((t, i) => {
						const e = x(t) ? t : [t];
						let s = Ci({}, i);
						for (const t of e) try {
							if (s = t(s), A(s)) return null;
						} catch (t) {
							return Rl.error("Error in Segment filterProperties:", t), null;
						}
						return s;
					})(e, i);
					if (A(n)) return s;
					o = n;
				}
				return s.event.properties = Object.assign({}, o, s.event.properties), s;
			};
			return {
				name: "PostHog JS",
				type: "enrichment",
				version: "1.0.0",
				isLoaded() {
					return !0;
				},
				load() {
					return Promise.resolve();
				},
				track(t) {
					return s(t, t.event.event);
				},
				page(t) {
					return s(t, dr);
				},
				identify(t) {
					return s(t, fr);
				},
				screen(t) {
					return s(t, "$screen");
				}
			};
		})(t, e, { filterProperties: r })).then(() => {
			i();
		}, (t) => {
			Rl.error("Failed to register the Segment integration", t), i();
		});
	}, e);
}
var Fl = "posthog-js";
function Al(t, { organization: i, projectId: e, prefix: s, severityAllowList: n = ["error"], sendExceptionsToPostHog: r = !0 } = {}) {
	return (o) => {
		var l, a, h, u, c;
		if ("*" !== n && !n.includes(o.level) || !t.__loaded) return o;
		o.tags || (o.tags = {});
		const d = t.requestRouter.endpointFor("ui", `/project/${t.config.token}/person/${t.get_distinct_id()}`);
		o.tags["PostHog Person URL"] = d, function(t) {
			const i = t.get_property(qn);
			return P(i) && i.sessionId === t.get_session_id() && M(i.size) && i.size > 0;
		}(t) && (o.tags["PostHog Recording URL"] = t.get_session_replay_url({ withTimestamp: !0 }));
		const v = (null == (l = o.exception) ? void 0 : l.values) || [], f = v.map((t) => Ci(Ci({}, t), {}, { stacktrace: t.stacktrace ? Ci(Ci({}, t.stacktrace), {}, {
			type: "raw",
			frames: (t.stacktrace.frames || []).map((t) => Ci(Ci({}, t), {}, { platform: "web:javascript" }))
		}) : void 0 })), p = {
			$exception_message: (null == (a = v[0]) ? void 0 : a.value) || o.message,
			$exception_type: null == (h = v[0]) ? void 0 : h.type,
			$exception_level: o.level,
			$exception_list: f,
			$sentry_event_id: o.event_id,
			$sentry_exception: o.exception,
			$sentry_exception_message: (null == (u = v[0]) ? void 0 : u.value) || o.message,
			$sentry_exception_type: null == (c = v[0]) ? void 0 : c.type,
			$sentry_tags: o.tags
		};
		var _;
		return i && e && (p.$sentry_url = (s || "https://sentry.io/organizations/") + i + "/issues/?project=" + e + "&query=" + o.event_id), r && (null == (_ = t.exceptions) || _.sendExceptionEvent(p)), o;
	};
}
var Ml = class {
	constructor(t, i, e, s, n, r) {
		this.name = Fl, this.setupOnce = function(o) {
			o(Al(t, {
				organization: i,
				projectId: e,
				prefix: s,
				severityAllowList: n,
				sendExceptionsToPostHog: null == r || r
			}));
		};
	}
};
var jl = class {
	constructor(t) {
		this.ac = (t, i, e) => {
			e && (e.noSessionId || e.activityTimeout || e.sessionPastMaximumLength || e.crossTabAdoption) && (ts.info("[PageViewManager] Session rotated, clearing pageview state", {
				sessionId: t,
				changeReason: e
			}), this.uc = void 0, this._instance.scrollManager.resetContext());
		}, this._instance = t, this.cc();
	}
	cc() {
		var t;
		this.hc = null == (t = this._instance.sessionManager) ? void 0 : t.onSessionId(this.ac);
	}
	destroy() {
		var t;
		null == (t = this.hc) || t.call(this), this.hc = void 0;
	}
	doPageView(i, e) {
		var s;
		const n = this.dc(i, e);
		return this.uc = {
			pathname: null !== (s = null == t ? void 0 : t.location.pathname) && void 0 !== s ? s : "",
			pageViewId: e,
			timestamp: i
		}, this._instance.scrollManager.resetContext(), n;
	}
	doPageLeave(t) {
		var i;
		return this.dc(t, null == (i = this.uc) ? void 0 : i.pageViewId);
	}
	doEvent() {
		var t;
		return { $pageview_id: null == (t = this.uc) ? void 0 : t.pageViewId };
	}
	dc(t, i) {
		const e = this.uc;
		if (!e) return { $pageview_id: i };
		let s = {
			$pageview_id: i,
			$prev_pageview_id: e.pageViewId
		};
		const n = this._instance.scrollManager.getContext();
		if (n && !this._instance.config.disable_scroll_properties) {
			let { maxScrollHeight: t, lastScrollY: i, maxScrollY: e, maxContentHeight: r, lastContentY: o, maxContentY: l } = n;
			if (!(O(t) || O(i) || O(e) || O(r) || O(o) || O(l))) {
				t = Math.ceil(t), i = Math.ceil(i), e = Math.ceil(e), r = Math.ceil(r), o = Math.ceil(o), l = Math.ceil(l);
				const n = t > 1 ? Z(i / t, 0, 1, ts) : 1, a = t > 1 ? Z(e / t, 0, 1, ts) : 1, h = r > 1 ? Z(o / r, 0, 1, ts) : 1, u = r > 1 ? Z(l / r, 0, 1, ts) : 1;
				s = mr(s, {
					$prev_pageview_last_scroll: i,
					$prev_pageview_last_scroll_percentage: n,
					$prev_pageview_max_scroll: e,
					$prev_pageview_max_scroll_percentage: a,
					$prev_pageview_last_content: o,
					$prev_pageview_last_content_percentage: h,
					$prev_pageview_max_content: l,
					$prev_pageview_max_content_percentage: u
				});
			}
		}
		return e.pathname && (s.$prev_pageview_pathname = e.pathname), e.timestamp && (s.$prev_pageview_duration = (t.getTime() - e.timestamp.getTime()) / 1e3), s;
	}
};
var Dl = ["flags", "surveys"];
var Nl = { exposure: "hidden" };
var Ll = ((t, i) => {
	const e = {};
	return Object.keys(i).forEach((t) => {
		e[t] = i[t];
	}), t.forEach(([t, i]) => {
		i.forEach((i) => {
			e[i] = t;
		});
	}), e;
})([
	[Nl, [
		"$people_distinct_id",
		An,
		"__cmpns",
		Dn,
		Mn,
		jn,
		Nn,
		Ln,
		zn,
		en,
		Un,
		dn,
		"$session_recording_enabled_server_side",
		Hn,
		qn,
		os,
		ys,
		bs,
		ps,
		fs,
		Cn,
		On,
		Vn,
		Gn,
		Kn,
		_s,
		gs,
		hs,
		Jn,
		Yn,
		Qn,
		Xn,
		Zn,
		tr,
		ir,
		or,
		lr,
		pn,
		_n,
		gn,
		mn,
		yn,
		bn,
		wn
	]],
	[{
		exposure: "hidden",
		storageGroup: "flags"
	}, [
		vs,
		ls,
		as,
		ms,
		ds
	]],
	[{
		exposure: "hidden",
		storageGroup: "flags",
		volatile: !0
	}, [cs, us]]
], {
	[vn]: {
		exposure: "event",
		shouldSkipFromEventProperties: F
	},
	[kn]: {
		exposure: "hidden",
		storageGroup: "surveys"
	},
	[xn]: {
		exposure: "hidden",
		storageGroup: "surveys",
		volatile: !0
	}
});
var Bl = [
	"$posthog_sr_group_event_trigger_",
	"$posthog_sr_group_url_trigger_",
	"$posthog_sr_group_sampling_"
];
var Ul = (t) => ((t, i) => Ll[i] || (Bl.some((t) => 0 === i.indexOf(t)) ? Nl : void 0))(0, t);
function zl() {
	try {
		return Intl.DateTimeFormat().resolvedOptions().timeZone;
	} catch (t) {
		return;
	}
}
var Hl = (t) => {
	const i = typeof document > "u" ? void 0 : document, e = null == i ? void 0 : i.createElement("a");
	return O(e) ? null : (e.href = t, e);
};
var ql = "<masked>";
var Wl = [
	"gclid",
	"gclsrc",
	"dclid",
	"gbraid",
	"wbraid",
	"fbclid",
	"msclkid",
	"twclid",
	"li_fat_id",
	"igshid",
	"ttclid",
	"rdt_cid",
	"epik",
	"qclid",
	"sccid",
	"oppref",
	"bfcid",
	"irclid",
	"_kx"
];
var Vl = ["ScCid", "SsCid"];
var Gl = (() => [
	...Wl,
	...Vl,
	"sscid"
])();
var Kl = function(t, i, e) {
	if (!(t && i && i.length && t.includes("?"))) return t;
	const s = t.split(/#(.*)/), n = s[1], r = (s[0] || "").split(/\?(.*)/), o = r[1];
	if (null == o) return t;
	const l = new Set(i), a = (t) => !!l.has(t) || (t.includes("%") || t.includes("+")) && l.has(((t) => {
		const i = t.replace(/\+/g, " ");
		try {
			return decodeURIComponent(i);
		} catch (t) {
			return i.replace(/(?:%[0-9a-fA-F]{2})+/g, (t) => {
				try {
					return decodeURIComponent(t);
				} catch (i) {
					return t.replace(/%[0-7][0-9a-fA-F]/g, (t) => decodeURIComponent(t));
				}
			});
		}
	})(t)), h = r[0], u = o.split("&"), c = [];
	for (let t = 0; u.length > t; t++) {
		const i = u[t].split("?");
		let s = 0;
		for (; i.length > s && !a(i[s].split("=")[0]);) s++;
		c.push(i.length > s ? i.slice(0, s).concat(i[s].split("=")[0] + "=" + e).join("?") : u[t]);
	}
	let d = h + "?" + c.join("&");
	return null != n && (d += "#" + n), d;
};
var Jl = () => {
	try {
		return "u" > typeof window && !1 !== window.navigator.onLine;
	} catch (t) {
		return !1;
	}
};
var Yl = (t, i) => t >= i && Jl();
var Ql = (t, i, e, s) => {
	if (0 === t) {
		if (Jl()) {
			const t = i + 1;
			return t === e && s(), t;
		}
		return i;
	}
	return 0;
};
var Xl = (t, i) => {
	try {
		let e;
		return JSON.stringify(t, (t, i) => {
			var s;
			return z(i) ? (null !== (s = e) && void 0 !== s || (e = /* @__PURE__ */ new WeakMap()), e.has(i) || e.set(i, $r(i)), e.get(i)) : "bigint" == typeof i ? i.toString() : i;
		}, i);
	} catch (i) {
		return w(t);
	}
};
var Zl = function(t, i) {
	const e = ((t.split("#")[0] || "").split(/\?(.*)/)[1] || "").replace(/^\?+/g, "").split("&");
	let s;
	for (let t = 0; e.length > t; t++) {
		const n = e[t].split(/=(.*)/);
		if (n[0] === i) {
			s = n;
			break;
		}
	}
	if (!x(s) || 2 > s.length) return "";
	{
		let t = s[1].replace(/\+/g, " ");
		try {
			t = decodeURIComponent(t);
		} catch (i) {
			ts.error("Skipping decoding for malformed query param: " + t);
		}
		return t;
	}
};
var ta = function(t, i) {
	const e = t.match(new RegExp(i + "=([^&]*)"));
	return e ? e[1] : null;
};
var ia = { sccid: Vl };
var ea = (() => [
	"utm_source",
	"utm_medium",
	"utm_campaign",
	"utm_content",
	"utm_term",
	"gad_source",
	"mc_cid",
	...Wl
])();
var sa = ["li_fat_id"];
function na(t, i, e) {
	if (!s) return {};
	const n = i ? [...Gl, ...e || []] : [], r = ra(Kl(s.URL, n, ql), t);
	return mr(function() {
		const t = {};
		return gr(sa, function(i) {
			const e = Tr(i);
			t[i] = e || null;
		}), t;
	}(), r);
}
function ra(t, i) {
	const e = ea.concat(i || []), s = {};
	return gr(e, function(i) {
		let e = Zl(t, i);
		!e && E.call(ia, i) && _r(ia[i], function(i) {
			e = e || Zl(t, i);
		}), s[i] = e || null;
	}), s;
}
var oa = [
	["google", /^https?:\/\/([^/?#]*\.)?google\.([a-z]{2,3}|co\.[a-z]{2}|com\.[a-z]{2})([/?#:]|$)/i],
	["bing", /^https?:\/\/([^/?#]*\.)?bing\.com([/?#:]|$)/i],
	["yahoo", /^https?:\/\/([^/?#]*\.)?yahoo\.com([/?#:]|$)/i],
	["duckduckgo", /^https?:\/\/([^/?#]*\.)?duckduckgo\.com([/?#:]|$)/i]
];
function la(t) {
	const i = function(t) {
		if (!t) return null;
		for (const [i, e] of oa) if (e.test(t)) return i;
		return null;
	}(t), e = "yahoo" != i ? "q" : "p", s = {};
	if (!F(i)) {
		s.$search_engine = i;
		const n = Zl(t, e);
		n.length && (s.ph_keyword = n);
	}
	return s;
}
function aa() {
	return navigator.language || navigator.userLanguage;
}
function ha() {
	const t = aa();
	return "string" == typeof t ? t.split("-")[0] : void 0;
}
var ua = "$direct";
function ca() {
	return (null == s ? void 0 : s.referrer) || ua;
}
function da(t, i, e = !1) {
	const s = t ? [...Gl, ...i || []] : [], r = e ? wi(null == n ? void 0 : n.href) : null == n ? void 0 : n.href, o = null == r ? void 0 : r.substring(0, 1e3);
	return {
		r: ca().substring(0, 1e3),
		u: o ? Kl(o, s, ql) : void 0
	};
}
function va(t, i = !1, e, s) {
	var n;
	const { r, u: o } = t, l = i ? wi(o) : o, a = l && e ? Kl(l, [...Gl, ...s || []], ql) : l, h = {
		$referrer: r,
		$referring_domain: null == r ? void 0 : r == ua ? ua : null == (n = Hl(r)) ? void 0 : n.host
	};
	if (a) {
		h.$current_url = a;
		const t = Hl(a);
		h.$host = null == t ? void 0 : t.host, h.$pathname = null == t ? void 0 : t.pathname, mr(h, ra(a));
	}
	if (r) mr(h, la(r));
	return h;
}
function fa() {
	try {
		return (/* @__PURE__ */ new Date()).getTimezoneOffset();
	} catch (t) {
		return;
	}
}
var pa = {
	flags: us,
	surveys: xn
};
var _a = [
	"cookie",
	"localstorage",
	"localstorage+cookie",
	"sessionstorage",
	"memory"
];
var ga = (t) => `${t}_cookie_identity_change_pending`;
var ma = (t) => {
	let i = "", e = 0;
	for (const s of t) {
		const t = encodeURIComponent(JSON.stringify(s).slice(1, -1)).length;
		if (e + t > 1e3) break;
		i += s, e += t;
	}
	return i;
};
var ya = "main";
var ba = [
	vs,
	ls,
	as,
	ms,
	cs,
	us,
	ds,
	ps
];
var wa = (t) => -1 !== ba.indexOf(t);
var $a = [Mn, jn];
var Sa = (t) => -1 !== $a.indexOf(t);
var Ea = (t, i) => {
	try {
		return JSON.stringify(t) === JSON.stringify(i);
	} catch (e) {
		return t === i;
	}
};
var ka = (t) => {
	if (!t) return {};
	const i = JSON.parse(t);
	return P(i) ? i : {};
};
var xa = (t) => {
	const i = t[as];
	return P(i) ? Ci(Ci({}, t), {}, { [as]: Object.fromEntries(Object.entries(i).map(([t, i]) => {
		var e;
		if (!P(i) || !("value" in i) || 1 !== (null == (e = i.metadata) ? void 0 : e.config_version)) return [t, i];
		const s = Ci(Ci({}, i), {}, { metadata: Ci({}, i.metadata) });
		delete s.value;
		for (const t of [
			"config_version",
			"rule_type",
			"rule_id",
			"variant_key",
			"forced_variant"
		]) delete s.metadata[t];
		return [t, s];
	})) }) : t;
};
var Ta = (t, i) => {
	gr(t, (e, s) => {
		const n = Ul(s);
		n && "event" !== n.exposure || {}.hasOwnProperty.call(i, s) || delete t[s];
	});
};
var Pa = class {
	constructor(i, e, s = !0, n = !i.cookieless_mode) {
		if (this.fc = {}, this.vc = !1, this.gc = !1, this.mc = !1, this.yc = !1, this.bc = !1, this._c = /* @__PURE__ */ new Map(), this.wc = !1, this.kc = !1, this.Sc = !1, this.xc = /* @__PURE__ */ new Set(), this.$c = /* @__PURE__ */ new Set(), this.Y = i, this.Cc = s, this.props = {}, this.Tc = void 0, this.Mc = ((t) => {
			let i = "";
			return t.token && (i = t.token.replace(/\+/g, "PL").replace(/\//g, "SL").replace(/=/g, "EQ")), t.persistence_name ? "ph_" + t.persistence_name : "ph_" + i + "_posthog";
		})(i), this.ao = i.disable_persistence || !!e, this.nc = this.Ic(i), this.mc = this.Ec(i), this.load(n), this.Ac(), i.debug && ts.info("Persistence loaded", i.persistence, Ci({}, this.props)), this.update_config(i, i, e), this.save(), t) {
			const i = () => this.flush();
			kr(t, "beforeunload", i, { capture: !1 }), kr(t, "pagehide", i, { capture: !1 }), this.ki = (i) => {
				if (this.vc && (!i.storageArea || i.storageArea === (null == t ? void 0 : t.localStorage)) && i.key) if (i.key !== this.Mc) {
					if (this.mc) {
						const t = Dl.find((t) => i.key === this.Rc(t));
						t && this.Oc(i.key, t);
					}
				} else this.Oc(i.key, ya);
			}, kr(t, "storage", this.ki);
		}
	}
	reconcileFeatureFlagsBeforeMerge() {
		return !(this.ao || this.bc || this.wc) && this.Pc();
	}
	markCrossTabFeatureFlagChanges(t) {
		Object.entries(t).forEach(([t, i]) => {
			const e = this._c.get(t);
			if (!wa(t) || !0 === e) return;
			if (!0 === i) return void this.Fc(t, !0);
			const s = new Set(e || []);
			i.forEach((t) => s.add(t)), s.size && this.Fc(t, s);
		});
	}
	onCrossTabFeatureFlagChange(t) {
		return this.$c.add(t), () => this.$c.delete(t);
	}
	destroy() {
		this.ki && t && (t.removeEventListener("storage", this.ki), this.ki = void 0), this.$c.clear();
	}
	Oc(t, i, e = !0) {
		if (this.ao) return !1;
		let s, n;
		try {
			if (n = Ur.Ie(t), F(n)) {
				const t = this.Dc(i);
				return t.storageValue = null, i !== ya ? t.persisted = !1 : this.Lc({}), !1;
			}
			s = ka(n);
		} catch (t) {
			return !1;
		}
		i === ya && this.Lc(s);
		const r = i === ya ? s : Ur.$e(this.Mc);
		if (r && this.Nc(r)) return !1;
		const o = this.jc(s, i, e);
		return i === ya && this.mc && !Ea(this.qc().main, s) || this.Bc(s, i, !0, n), o;
	}
	Nc(t) {
		const i = this.props[Rn], e = t[Rn];
		return !O(i) && !O(e) && i !== e;
	}
	Bc(t, i, e, s) {
		const n = this.Dc(i);
		n.storageValue = s, i !== ya && (n.persisted = e);
		try {
			n.fingerprint = this.zc(t, i);
		} catch (t) {
			n.fingerprint = void 0;
		}
	}
	jc(t, i, e) {
		let s = !1;
		return ba.forEach((e) => {
			var n;
			const r = null == (n = Ul(e)) ? void 0 : n.storageGroup;
			if (i === ya && this.mc && r || i !== ya && r !== i) return;
			const o = e in t, l = this.Hc(e, o ? t[e] : void 0), a = this._c.has(e) ? e in this.props : o;
			a === e in this.props && Ea(l, this.props[e]) || (a ? this.Uc(e, l, !1) : this.Wc(e, !1), s = !0);
		}), s && e && this.$c.forEach((t) => t()), s;
	}
	Lc(t) {
		const i = this.gc && this.Y.cookieWinsOnConflict ? [...Hr, ...this.Y.cookie_persisted_properties || []] : [];
		$a.forEach((e) => {
			this.xc.has(e) || -1 !== i.indexOf(e) || (e in t ? Ea(t[e], this.props[e]) || this.Uc(e, t[e], !1) : e in this.props && this.Wc(e, !1));
		});
	}
	Vc() {
		return this.gc && this.vc && !this.Y.cookieWinsOnConflict;
	}
	Gc() {
		if (!this.Vc()) return;
		let t, i;
		try {
			t = Lr.Ie(this.Mc) || void 0;
		} catch (t) {
			return;
		}
		if (t && t !== this.Qc) {
			this.Qc = t;
			try {
				i = Vr(JSON.parse(t));
			} catch (t) {
				return;
			}
			$a.forEach((t) => {
				!(t in i) || t in this.props || this.xc.has(t) || this.Uc(t, i[t], !1);
			});
		}
	}
	Jc(t) {
		if (this.Vc()) try {
			const i = Gr(t, this.Y.cookie_persisted_properties || []);
			if (C(i)) return;
			const e = JSON.stringify(i);
			if (e === this.Qc) return;
			const s = Lr.Ie(this.Mc) || void 0;
			s === e && (this.Qc = s);
		} catch (t) {}
	}
	Pc() {
		if (!this.vc) return !1;
		try {
			this.Sc = !1;
			const t = Ur.Ie(this.Mc), i = this.Dc(ya);
			let e, s = !1, n = !1;
			if (t !== i.storageValue) if (F(t)) R(i.storageValue) && this.Lc({}), i.storageValue = null;
			else {
				if (e = ka(t), this.Lc(e), this.Sc = !this.kc && this.Nc(e), this.Sc) return !1;
				n = this.jc(e, ya, !1), !this.mc || Ea(this.qc().main, e) ? this.Bc(e, ya, !0, t) : i.storageValue = t, s = !0;
			}
			return this.mc && Dl.forEach((t) => {
				const i = Ur.Ie(this.Rc(t)), r = this.Dc(t), o = e || {}, l = s && ba.some((i) => {
					var e;
					return (null == (e = Ul(i)) ? void 0 : e.storageGroup) === t && i in o;
				});
				if (i === r.storageValue && !l) return;
				if (F(i)) return r.storageValue = null, r.persisted = !1, void (l && (n = this.jc(o, t, !1) || n));
				const a = ka(i);
				n = this.jc(a, t, !1) || n, this.Bc(a, t, !0, i);
			}), n;
		} catch (t) {
			return !1;
		}
	}
	Fc(t, i) {
		this._c.set(t, i);
		const e = Ul(t);
		null != e && e.volatile || (this.Dc((this.mc ? null == e ? void 0 : e.storageGroup : void 0) || ya).fingerprint = void 0, this.Zc(t));
	}
	Kc() {
		ba.forEach((t) => this._c.set(t, !0));
	}
	Ac() {
		if (this.vc) try {
			const t = Ur.Ie(this.Mc), i = ka(t);
			this.Dc(ya).storageValue = t, ba.forEach((t) => {
				var e;
				const s = this.mc ? null == (e = Ul(t)) ? void 0 : e.storageGroup : void 0, n = s ? Ur.Ie(this.Rc(s)) : null;
				if (s) {
					const t = this.Dc(s);
					t.storageValue = n, t.persisted = !F(n);
				}
				const r = s && !F(n) ? ka(n) : i;
				t in this.props ? this.Yc(t, r[t], this.props[t]) : t in r && this.Fc(t, !0);
			});
		} catch (t) {}
	}
	Hc(t, i) {
		const e = this._c.get(t);
		if (!e) return i;
		if (!0 === e) return this.props[t];
		if ("$active_feature_flags" === t) {
			const s = new Set(x(i) ? i : []), n = new Set(x(this.props[t]) ? this.props[t] : []);
			return e.forEach((t) => n.has(t) ? s.add(t) : s.delete(t)), Array.from(s);
		}
		const s = P(i) ? Ci({}, i) : {}, n = P(this.props[t]) ? this.props[t] : {};
		return e.forEach((t) => {
			t in n ? s[t] = n[t] : delete s[t];
		}), s;
	}
	Yc(t, i, e) {
		if (!wa(t)) return;
		const s = this._c.get(t);
		if (!0 === s) return;
		let n = i;
		if (this.vc) try {
			var r;
			const i = this.mc ? null == (r = Ul(t)) ? void 0 : r.storageGroup : void 0, e = i ? this.Rc(i) : this.Mc;
			n = ka(Ur.Ie(e))[t];
		} catch (t) {}
		const o = new Set(s || []);
		if ("$active_feature_flags" === t) {
			if (!O(i) && !x(i) || !O(n) && !x(n) || !x(e)) return void this.Fc(t, !0);
			const s = new Set(i || []), r = new Set(n || []), l = new Set(e);
			(/* @__PURE__ */ new Set([...s, ...l])).forEach((t) => {
				s.has(t) !== l.has(t) && o.add(t);
			}), o.forEach((t) => {
				r.has(t) === l.has(t) && o.delete(t);
			});
		} else {
			if (!P(e)) return void (Ea(n, e) ? this._c.delete(t) : this.Fc(t, !0));
			{
				if (!O(i) && !P(i) || O(i) && C(e) && O(n)) return void this.Fc(t, !0);
				const s = P(i) ? i : {}, r = P(n) ? n : {};
				(/* @__PURE__ */ new Set([...Object.keys(s), ...Object.keys(e)])).forEach((t) => {
					t in s == t in e && Ea(s[t], e[t]) || o.add(t);
				}), o.forEach((t) => {
					t in r == t in e && Ea(r[t], e[t]) && o.delete(t);
				});
			}
		}
		o.size ? this.Fc(t, o) : this._c.delete(t);
	}
	Xc() {
		var t;
		const i = null == (t = this.Y) ? void 0 : t.persistence_save_debounce_ms;
		return M(i) && i > 0 ? i : 0;
	}
	eh(t) {
		if (this.Y.cookieWinsOnConflict && "localstorage+cookie" === this.Y.persistence.toLowerCase()) if (t) try {
			const i = Gr(t, this.Y.cookie_persisted_properties || []), e = Jr(i, this.Y.cookie_persisted_properties || []), s = JSON.stringify(i) + "|" + JSON.stringify(e), n = Lr.Ie(this.Mc) || void 0;
			n && Qr(this.Mc, n) === s && (this.ih = s, this.nh = n);
		} catch (t) {}
		else try {
			const t = Lr.Ie(this.Mc) || void 0;
			this.ih = t ? Qr(this.Mc, t) : void 0, this.nh = t;
		} catch (t) {}
	}
	syncCookieProperties() {
		return this.sh(this.Y);
	}
	sh(t, i = !1) {
		if (this.ao && !i || this.bc || !t.cookieWinsOnConflict || "localstorage+cookie" !== t.persistence.toLowerCase()) return !1;
		let e;
		try {
			e = Lr.Ie(this.Mc) || void 0;
		} catch (t) {}
		if (!e || e === this.nh) return !1;
		const s = Qr(this.Mc, e);
		let n;
		try {
			n = Vr(JSON.parse(e));
		} catch (t) {
			return !1;
		}
		if ((Lr.Ie(this.Mc) || void 0) !== e) return !1;
		this.ih = s, this.nh = e;
		const r = Yr(this.Mc, e), o = [...Hr, ...r.properties], l = {};
		if (Object.keys(n).forEach((t) => {
			const i = n[t];
			(O(i) || F(i) || "" === i || "$user_state" === t && "anonymous" !== i && "identified" !== i) && (l[t] = !0, delete n[t]);
		}), C(n)) return !1;
		const a = "distinct_id" in n || "anonymous" === n.$user_state || "identified" === n.$user_state, h = this.props, u = h[Rn], c = h[Jn], d = mr({}, h);
		[...Hr, ...t.cookie_persisted_properties || []].forEach((t) => {
			if (-1 !== o.indexOf(t) && !(t in n) && !l[t] && (a || "distinct_id" !== t && "$user_state" !== t)) {
				const i = d[t];
				(r.isValid || -1 === Hr.indexOf(t) || !1 !== i && 0 !== i) && delete d[t];
			}
		}), this.props = mr(d, n), ba.forEach((t) => {
			const i = t in this.props;
			t in h === i && Ea(h[t], this.props[t]) || (i ? this.Yc(t, h[t], this.props[t]) : this.Fc(t, !0));
		}), !a || "$user_state" in n || "$user_state" in this.props || this.Uc(Jn, ar);
		const v = this.props[Rn], f = this.props[Jn];
		return !a || v === u && f === c || (this.kc = !0, this.yc = !0, eo.Te(ga(this.Mc), !0), this.Wc(ps), this.Wc(ls), this.Wc(vs), this.Wc(as), this.Wc(ms), this.Wc(cs), this.Wc(us), this.Wc(hs), this.Wc(_s), "anonymous" !== f || "identified" !== c && "anonymous" !== n.$user_state && (O(u) || v === u) || (Ta(this.props, n), this.Wc(fs)), "identified" === f ? this.props.$user_id = v : delete this.props.$user_id, this.Wc(An)), !0;
	}
	consumeCookieIdentityChange() {
		const t = ga(this.Mc), i = this.yc || !!eo.Ie(t);
		return this.yc = !1, i && eo.Ae(t), i;
	}
	rh(t = !1) {
		return !(this.bc || this.ao && !t || !this.Y.cookieWinsOnConflict || "localstorage+cookie" !== this.Y.persistence.toLowerCase() || (this.bc = !0, 0));
	}
	oh() {
		this.bc && (O(this.ah) || (clearTimeout(this.ah), this.ah = void 0), delete this.fc[ya], this.uh(!0));
	}
	hh(t = !0) {
		if (this.bc) try {
			t ? this.oh() : O(this.ah) || (clearTimeout(this.ah), this.ah = void 0);
		} finally {
			this.bc = !1;
		}
	}
	isDisabled() {
		return !!this.ao;
	}
	Ic(i) {
		-1 === _a.indexOf(i.persistence.toLowerCase()) && (ts.critical("Unknown persistence type " + i.persistence + "; falling back to localStorage+cookie"), i.persistence = "localStorage+cookie");
		const e = ((i = [], e = !1, s = () => !1) => {
			const n = [...Hr, ...i];
			return Ci(Ci({}, Ur), {}, {
				$e(t) {
					try {
						let r, o = {};
						try {
							r = Lr.Ie(t) || void 0, o = r ? Vr(JSON.parse(r)) : {};
						} catch (t) {}
						const l = JSON.parse(Ur.Ie(t) || "{}");
						let a;
						if (e) {
							const e = Yr(t, r), s = [...Hr, ...e.properties], h = {};
							Object.keys(o).forEach((t) => {
								const i = o[t];
								F(i) || "" === i || "$user_state" === t && "anonymous" !== i && "identified" !== i || (h[t] = i);
							});
							const u = "distinct_id" in h || "anonymous" === h.$user_state || "identified" === h.$user_state;
							if (Object.keys(h).length > 0) {
								var i;
								const t = l[Rn], r = null !== (i = l.$user_state) && void 0 !== i ? i : ar;
								n.forEach((t) => {
									if (-1 !== s.indexOf(t) && !(t in o) && (u || "distinct_id" !== t && "$user_state" !== t)) {
										const i = l[t];
										(e.isValid || -1 === Hr.indexOf(t) || !1 !== i && 0 !== i) && delete l[t];
									}
								}), !u || "$user_state" in o || "$user_state" in l || (l[Jn] = ar), !u || ("distinct_id" in h ? h[Rn] : l[Rn]) === t && ("$user_state" in h ? h[Jn] : l[Jn]) === r || (zr.forEach((t) => delete l[t]), "identified" === h.$user_state && "distinct_id" in h ? l.$user_id = h[Rn] : delete l.$user_id, "identified" !== h.$user_state && (delete l[Wn], delete l[fs]), delete l.__alias);
							}
							a = mr(l, h);
						} else a = mr(o, l);
						return s() || Ur.Te(t, a), a;
					} catch (t) {}
					return null;
				},
				Te(t, s, n, r, o, l) {
					const a = Ur.Te(t, s, void 0, void 0, l);
					try {
						const h = Gr(s, i);
						if (Object.keys(h).length) {
							if (e) {
								const e = qr(t), u = Jr(h, i);
								if (Lr.Te(e, u, n, r, o, l), Lr.Ie(e) !== JSON.stringify(u)) {
									Lr.Ae(e, r);
									const i = Gr(s);
									return Lr.Te(t, i, n, r, o, l), a;
								}
							}
							Lr.Te(t, h, n, r, o, l);
						}
					} catch (t) {
						Ur.Re(t);
					}
					return a;
				},
				Ae(i, e) {
					try {
						t?.localStorage.removeItem(i), Lr.Ae(i, e), Lr.Ae(qr(i), e);
					} catch (t) {
						Ur.Re(t);
					}
				}
			});
		})(i.cookie_persisted_properties || [], i.cookieWinsOnConflict, () => !!this.ao);
		let s, n = !1, r = !1;
		const o = i.persistence.toLowerCase();
		return "localstorage" === o && Ur.Ce() ? (s = Ur, r = !0) : "localstorage+cookie" === o && e.Ce() ? (s = e, r = !0, n = !0) : "sessionstorage" === o && eo.Ce() ? s = eo : "memory" === o ? s = Zr : "cookie" === o && Lr.Ce() ? (s = Lr, n = !0) : e.Ce() ? (s = e, r = !0, n = !0) : Lr.Ce() ? (s = Lr, n = !0) : s = Zr, this.vc = r, this.gc = n, s;
	}
	Rc(t) {
		return `${this.Mc}__${t}`;
	}
	Ec(t) {
		return this.vc && !!t.split_storage;
	}
	dh() {
		return this.nc === Lr;
	}
	properties() {
		const t = {};
		return gr(this.props, (i, e) => {
			const s = Ul(e);
			if (!s || "event" === s.exposure) {
				var n;
				if (null == s || null == (n = s.shouldSkipFromEventProperties) ? void 0 : n.call(s, i)) return;
				t[e] = i;
			}
		}), t;
	}
	load(t = !1) {
		if (this.ao && !t) return;
		const i = this.Y.cookieWinsOnConflict && "localstorage+cookie" === this.Y.persistence.toLowerCase(), e = i ? Ur.$e(this.Mc) : null;
		let s = {};
		if (i) try {
			s = Vr(Lr.$e(this.Mc)), gr(s, (t, i) => {
				(O(t) || F(t) || "" === t) && delete s[i];
			});
		} catch (t) {}
		const n = this.nc.$e(this.Mc);
		if (n && (this.props = mr({}, n)), this.mc && this.fh(), i && n) {
			var r, o;
			const t = null == e ? void 0 : e[Rn], i = null !== (r = null == e ? void 0 : e.$user_state) && void 0 !== r ? r : ar, l = n[Rn], a = null !== (o = n.$user_state) && void 0 !== o ? o : ar, h = eo.$e(this.Mc), u = !O(t) || !O(null == e ? void 0 : e.$user_state) || !!h && !C(h);
			if (l !== t || a !== i) {
				u && (this.yc = !0, this.ao || eo.Te(ga(this.Mc), !0));
				const e = mr({}, this.props);
				zr.forEach((t) => delete e[t]), u && "anonymous" === a && ("identified" === i || "anonymous" === s.$user_state || !O(t) && l !== t) && (Ta(e, s), delete e[fs]), this.props = e;
				const n = /* @__PURE__ */ new Set();
				zr.forEach((t) => {
					var i;
					const e = null == (i = Ul(t)) ? void 0 : i.storageGroup;
					e && n.add(e);
				}), n.forEach((t) => {
					if (this.ao) return;
					const i = {};
					gr(this.props, (e, s) => {
						var n;
						(null == (n = Ul(s)) ? void 0 : n.storageGroup) === t && (i[s] = e);
					});
					const e = xa(i);
					C(i) ? (Ur.Ae(this.Rc(t)), this.fc[t] = {}) : Ur.Te(this.Rc(t), e) && (this.fc[t] = {
						persisted: !0,
						fingerprint: this.zc(e, t)
					});
				});
			}
		}
		eo.Ie(ga(this.Mc)) && (this.yc = !0);
	}
	fh() {
		for (const t of Dl) {
			const i = Ur.$e(this.Rc(t));
			if (i && !C(i)) {
				const e = this.Dc(t);
				e.persisted = !0, this.ph(t) || (e.fingerprint = this.zc(i, t)), this.gh(t, i) || mr(this.props, i);
			}
		}
	}
	ph(t) {
		return Object.keys(this.props).some((i) => {
			var e;
			return (null == (e = Ul(i)) ? void 0 : e.storageGroup) === t;
		});
	}
	gh(t, i) {
		const e = pa[t];
		if (!e) return !1;
		const s = i[e], n = this.props[e];
		return M(s) && M(n) && n > s;
	}
	refreshKey(t) {
		this.mh([t]);
	}
	mh(t) {
		if (this.ao) return;
		let i, e = !1;
		const s = () => (e || (i = this.nc.$e(this.Mc), e = !0), i);
		t.forEach((t) => {
			var i;
			if (this.xc.has(t)) return;
			const e = this.mc ? null == (i = Ul(t)) ? void 0 : i.storageGroup : void 0, n = e ? Ur.$e(this.Rc(e)) : s();
			if (n && t in n) this.Uc(t, n[t], !1);
			else {
				if (e) {
					const i = s();
					if (i && t in i) return void this.Uc(t, i[t], !1);
				}
				this.Wc(t, !1);
			}
		});
	}
	refreshMetaIdentifiers() {
		this.ao || (this.yh() ? this.bh() : this.mh($a));
	}
	bh() {
		const t = this._h();
		(O(t) || t !== this.wh) && (this.mh($a), this.kh(t));
	}
	kh(t = this._h()) {
		this.wh = 0 === this.xc.size ? t : void 0;
	}
	refreshMetaIdentifiersBeforeCapture() {
		this.ao || this.bc || (this.yh() || this.Gc(), this.bh());
	}
	yh() {
		return this.nc === Lr || this.nc === eo || this.nc === Zr;
	}
	_h() {
		const t = this.nc.Ie(this.Mc);
		return R(t) ? t : void 0;
	}
	save() {
		if (this.ao) return;
		const t = this.Xc();
		t > 0 ? O(this.ah) && (this.ah = setTimeout(() => {
			this.ah = void 0, this.uh();
		}, t)) : this.uh();
	}
	flush() {
		O(this.ah) || (clearTimeout(this.ah), this.ah = void 0, this.uh());
	}
	uh(t = !1) {
		if (this.ao || this.bc && !t) return;
		t || (this.syncCookieProperties(), this.yh() && this.refreshMetaIdentifiers());
		const i = !t && !this.wc;
		i || (this.Sc = !1);
		const e = !!i && this.Pc();
		if (this.Sc) return void (this.Y.debug && ts.warn("skipping persistence write because storage belongs to a different distinct ID"));
		if (t || this.Gc(), this.mc) return this.Sh(), void (e && this.$c.forEach((t) => t()));
		const s = this.xh(this.nc, this.Mc, this.props, ya);
		"written" === s && (this.eh(this.props), this.Jc(this.props)), "failed" !== s && (this._c.clear(), this.kc = !1, this.xc.clear()), "written" === s && this.kh(), e && this.$c.forEach((t) => t());
	}
	Sh() {
		const { main: t, groups: i } = this.qc(), e = this.xh(this.nc, this.Mc, t, ya);
		"written" === e && (this.eh(t), this.Jc(t)), "failed" !== e && (this.kc = !1, this.xc.clear(), ba.forEach((t) => {
			var i;
			null != (i = Ul(t)) && i.storageGroup || this._c.delete(t);
		})), "written" === e && this.kh();
		for (const t of Dl) {
			var s;
			const e = i[t];
			if (C(e) && !(null == (s = this.fc[t]) ? void 0 : s.persisted)) {
				ba.forEach((i) => {
					var e;
					(null == (e = Ul(i)) ? void 0 : e.storageGroup) === t && this._c.delete(i);
				});
				continue;
			}
			const n = this.xh(Ur, this.Rc(t), e, t);
			"failed" !== n && ba.forEach((i) => {
				const e = Ul(i);
				(null == e ? void 0 : e.storageGroup) !== t || "written" !== n && e.volatile || this._c.delete(i);
			});
		}
	}
	qc() {
		const t = {}, i = {
			flags: {},
			surveys: {}
		};
		return gr(this.props, (e, s) => {
			var n;
			const r = null == (n = Ul(s)) ? void 0 : n.storageGroup;
			r ? i[r][s] = e : t[s] = e;
		}), {
			main: t,
			groups: i
		};
	}
	zc(t, i) {
		if (i === ya) return JSON.stringify(t) + "|" + this.$h + "|" + this.Ch + "|" + this.Th;
		const e = {};
		return gr(t, (t, i) => {
			var s;
			e[i] = (null == (s = Ul(i)) ? void 0 : s.volatile) ? "__volatile__" : t;
		}), JSON.stringify(e);
	}
	xh(t, i, e, s) {
		const n = this.Dc(s);
		if (s !== ya && !n.dirty && !O(n.fingerprint)) return "skipped";
		let r, o = e;
		try {
			if (o = xa(e), r = this.zc(o, s), r === n.fingerprint) return n.dirty = !1, "skipped";
		} catch (t) {
			r = void 0;
		}
		return t.Te(i, o, this.$h, this.Ch, this.Th, this.Y.debug) ? (n.dirty = !1, s !== ya && (n.persisted = !0), O(r) || (n.fingerprint = r), this.vc && (n.storageValue = Ur.Ie(i)), "written") : (this.Y.debug && ts.warn(`failed to persist storage entry "${i}"; will retry on next save`), "failed");
	}
	remove({ keepGroupEntries: t = !1 } = {}) {
		if (this.Kc(), O(this.ah) || (clearTimeout(this.ah), this.ah = void 0), this.nc.Ae(this.Mc, !1), this.nc.Ae(this.Mc, !0), !t && this.Cc) for (const t of Dl) Ur.Ae(this.Rc(t));
		t ? delete this.fc[ya] : this.fc = {}, this.ih = void 0, this.nh = void 0, this.Qc = void 0;
	}
	clear() {
		this.remove(), this.props = {}, this.Tc = void 0;
	}
	register_once(t, i, e) {
		if (P(t)) {
			this.syncCookieProperties(), O(i) && (i = "None"), this.$h = O(e) ? this.Mh : e;
			let s = !1;
			if (gr(t, (t, e) => {
				this.props.hasOwnProperty(e) && this.props[e] !== i || (this.Uc(e, t), s = !0);
			}), s) return this.save(), !0;
		}
		return !1;
	}
	register(t, i) {
		if (P(t)) {
			this.syncCookieProperties(), this.$h = O(i) ? this.Mh : i;
			let e = !1;
			if (gr(t, (i, s) => {
				t.hasOwnProperty(s) && (this.props[s] !== i || P(i) || x(i)) && (this.Uc(s, i), e = !0);
			}), e) return this.save(), !0;
		}
		return !1;
	}
	unregister(t) {
		this.syncCookieProperties();
		const i = "string" == typeof t ? [t] : t;
		let e = !1;
		for (const t of i) t in this.props && (this.Wc(t), e = !0);
		e && this.save();
	}
	update_campaign_params() {
		const t = null == s ? void 0 : s.URL;
		if (t === this.Tc) return;
		const i = na(this.Y.custom_campaign_params, this.Y.mask_personal_data_properties, this.Y.custom_personal_data_properties), e = !C(wr(i));
		return e && this.register(i), this.Tc = t, e ? i : void 0;
	}
	update_search_keyword() {
		this.register(function() {
			const t = null == s ? void 0 : s.referrer;
			return t ? la(t) : {};
		}());
	}
	update_referrer_info() {
		var t;
		this.register_once({
			$referrer: ca(),
			$referring_domain: (null == s ? void 0 : s.referrer) && (null == (t = Hl(s.referrer)) ? void 0 : t.host) || ua
		}, void 0);
	}
	set_initial_person_info() {
		if (this.props.$initial_campaign_params || this.props.$initial_referrer_info) return;
		const t = da(this.Y.mask_personal_data_properties, this.Y.custom_personal_data_properties, this.Y.disable_capture_url_hashes);
		this.register_once({ [tr]: this.gc ? {
			r: ma(t.r),
			u: t.u ? ma(t.u) : void 0
		} : t }, void 0);
	}
	get_initial_props() {
		const t = {};
		gr([Zn, Xn], (i) => {
			const e = this.props[i];
			e && gr(e, function(i, e) {
				t["$initial_" + b(e)] = i;
			});
		});
		const i = this.props[tr];
		if (i) mr(t, function(t, i = !1, e, s) {
			const n = va(t, i, e, s), r = {};
			return gr(n, function(t, i) {
				r[`$initial_${b(i)}`] = t;
			}), r;
		}(i, this.Y.disable_capture_url_hashes, this.Y.mask_personal_data_properties, this.Y.custom_personal_data_properties));
		return t;
	}
	safe_merge(t) {
		return gr(this.props, function(i, e) {
			e in t || (t[e] = i);
		}), t;
	}
	update_config(t, i, e) {
		const s = t.persistence !== i.persistence, n = !((t, i) => {
			if (t.length !== i.length) return !1;
			const e = [...t].sort(), s = [...i].sort();
			return e.every((t, i) => t === s[i]);
		})(t.cookie_persisted_properties || [], i.cookie_persisted_properties || []), r = s || n, o = t.cookieWinsOnConflict !== i.cookieWinsOnConflict, l = t.disable_persistence || !!e, a = !!this.ao && !l;
		l || this.sh(i, a), this.Y = t, !l && (s || n || o) && (this.ih = void 0, this.nh = void 0, this.Qc = void 0, this.sh(Ci(Ci({}, t), {}, { cookie_persisted_properties: i.cookie_persisted_properties }), a));
		const h = r || o ? this.Ic(t) : this.nc;
		this.Ih();
		const u = this.Ec(t), c = r || u !== this.mc, d = !l && (c || t.cross_subdomain_cookie !== this.Ch || t.secure_cookie !== this.Th) && this.rh(a);
		this.wc = c;
		try {
			if (this.Mh = this.$h = t.cookie_expiration, this.set_disabled(l), this.set_cross_subdomain(t.cross_subdomain_cookie), this.set_secure(t.secure_cookie), c) {
				const t = this.props;
				this.clear(), this.nc = h, this.mc = u, this.props = t, this.save();
			} else o && (this.nc = h, l || (delete this.fc[ya], this.uh()));
		} finally {
			this.wc = !1, d && this.hh();
		}
	}
	Ih() {
		const t = this.props[tr];
		if (!this.gc || !P(t) || "string" != typeof t.r) return;
		const i = ma(t.r), e = "string" == typeof t.u ? ma(t.u) : t.u;
		i === t.r && e === t.u || this.Uc(tr, Ci(Ci({}, t), {}, {
			r: i,
			u: e
		}));
	}
	set_disabled(t) {
		this.ao = t, this.ao ? this.remove() : this.save();
	}
	set_cross_subdomain(t) {
		t !== this.Ch && (this.Ch = t, this.remove({ keepGroupEntries: !0 }), this.save());
	}
	set_secure(t) {
		t !== this.Th && (this.Th = t, this.remove({ keepGroupEntries: !0 }), this.save());
	}
	set_event_timer(t, i) {
		const e = this.props.__timers || {};
		e[t] = i, this.Uc(Dn, e), this.save();
	}
	remove_event_timer(t) {
		const i = this.props.__timers || {}, e = i[t];
		return O(e) || (delete i[t], this.Uc(Dn, i), this.save()), e;
	}
	get_property(t) {
		return this.props[t];
	}
	set_property(t, i) {
		this.Uc(t, i), this.save();
	}
	Uc(t, i, e = !0) {
		var s;
		const n = this.props[t];
		this.props[t] = i, e && ("distinct_id" !== t && "$user_state" !== t || n === i || (this.kc = !0), Sa(t) && !Ea(n, i) && this.xc.add(t), this.Yc(t, n, i), null != (s = Ul(t)) && s.volatile || this.Zc(t));
	}
	Wc(t, i = !0) {
		delete this.props[t], i && (wa(t) && this.Fc(t, !0), Sa(t) && this.xc.add(t), this.Zc(t));
	}
	Zc(t) {
		var i;
		const e = null == (i = Ul(t)) ? void 0 : i.storageGroup;
		e && (this.Dc(e).dirty = !0);
	}
	Dc(t) {
		return this.fc[t] || (this.fc[t] = {});
	}
};
var Oa = {
	Activation: "events",
	Cancellation: "cancelEvents"
};
var Aa = {
	Popover: "popover",
	API: "api",
	Widget: "widget",
	ExternalSurvey: "external_survey"
};
var Na = {
	SHOWN: "survey shown",
	DISMISSED: "survey dismissed",
	SENT: "survey sent",
	ABANDONED: "survey abandoned"
};
var La = {
	SURVEY_ID: "$survey_id",
	SURVEY_NAME: "$survey_name",
	SURVEY_RESPONSE: "$survey_response",
	SURVEY_ITERATION: "$survey_iteration",
	SURVEY_ITERATION_START_DATE: "$survey_iteration_start_date",
	SURVEY_PARTIALLY_COMPLETED: "$survey_partially_completed",
	SURVEY_SUBMISSION_ID: "$survey_submission_id",
	SURVEY_QUESTIONS: "$survey_questions",
	SURVEY_COMPLETED: "$survey_completed",
	PRODUCT_TOUR_ID: "$product_tour_id",
	SURVEY_LAST_SEEN_DATE: "$survey_last_seen_date",
	SURVEY_LANGUAGE: "$survey_language"
};
var Ba = {
	Popover: "popover",
	Inline: "inline"
};
function Ua(t) {
	let i = !0;
	return { dispose() {
		if (i) {
			i = !1;
			const e = t();
			e && T(e.then) && e.then(void 0, () => {});
		}
	} };
}
var za = is("[RateLimiter]");
var Ha = class {
	constructor(t) {
		this.serverLimits = {}, this.lastEventRateLimited = !1, this.checkForLimiting = (t) => {
			const i = t.text;
			if (i && i.length) try {
				(JSON.parse(i).quota_limited || []).forEach((t) => {
					za.info(`${t || "events"} is quota limited.`), this.serverLimits[t] = (/* @__PURE__ */ new Date()).getTime() + 6e4;
				});
			} catch (t) {
				za.warn(`could not rate limit - continuing. Error: "${null == t ? void 0 : t.message}"`, { text: i });
				return;
			}
		}, this.instance = t, this.lastEventRateLimited = this.clientRateLimitContext(!0).isRateLimited;
	}
	get captureEventsPerSecond() {
		var t;
		return (null == (t = this.instance.config.rate_limiting) ? void 0 : t.events_per_second) || 10;
	}
	get captureEventsBurstLimit() {
		var t;
		return Math.max((null == (t = this.instance.config.rate_limiting) ? void 0 : t.events_burst_limit) || 10 * this.captureEventsPerSecond, this.captureEventsPerSecond);
	}
	get isClientRateLimited() {
		return 1 > this.Eh().tokens;
	}
	clientRateLimitContext(t = !1) {
		var i;
		const e = this.Eh(), s = 1 > e.tokens;
		if (s || t || (e.tokens = Math.max(0, e.tokens - 1)), s && !t) {
			const t = (M(e.dropped) ? e.dropped : 0) + 1;
			e.dropped = t, !this.lastEventRateLimited && this.Ah(t) && (e.dropped = 0);
		}
		return this.lastEventRateLimited = s, null == (i = this.instance.persistence) || i.set_property("$capture_rate_limit", e), {
			isRateLimited: s,
			remainingTokens: e.tokens
		};
	}
	Eh() {
		var t;
		const { captureEventsBurstLimit: i, captureEventsPerSecond: e } = this, s = (/* @__PURE__ */ new Date()).getTime(), n = null == (t = this.instance.persistence) ? void 0 : t.get_property(Qn), r = n ? Ci({}, n) : {
			tokens: i,
			last: s
		};
		return r.tokens += Math.max(0, s - r.last) / 1e3 * e, r.last = Math.max(r.last, s), r.tokens > i && (r.tokens = i), r;
	}
	Rh(t) {
		const i = this.instance.config.property_denylist;
		return !x(i) || !i.includes(t);
	}
	Oh() {
		var t;
		if (this.Rh("$current_url") && this.Rh("$pathname") && (null == n ? void 0 : n.pathname)) return `${null !== (t = n.origin) && void 0 !== t ? t : ""}${n.pathname}`;
	}
	Ah(t) {
		var i, e;
		const { captureEventsBurstLimit: s, captureEventsPerSecond: n } = this, r = this.Oh(), o = this.Rh("$session_id") ? null == (i = (e = this.instance).get_session_id) ? void 0 : i.call(e) : void 0, l = [
			`${t} event(s) dropped since the last warning`,
			r ? `triggered on ${r}` : void 0,
			o ? `session ${o}` : void 0
		].filter(Boolean).join(", ");
		return !!this.instance.capture("$$client_ingestion_warning", { $$client_ingestion_warning_message: `posthog-js client rate limited: ${l}. Config is set to ${n} events per second and ${s} events burst limit.` }, { skip_client_rate_limiting: !0 });
	}
	isServerRateLimited(t) {
		const i = this.serverLimits[t || "events"] || !1;
		return !1 !== i && (/* @__PURE__ */ new Date()).getTime() < i;
	}
};
var qa = is("[RemoteConfig]");
var Wa = class {
	constructor(t) {
		this._instance = t;
	}
	get remoteConfig() {
		var t;
		return null == (t = c._POSTHOG_REMOTE_CONFIG) || null == (t = t[this._instance.config.token]) ? void 0 : t.config;
	}
	Ph(t) {
		const i = rs(this._instance);
		i ? i(this._instance, "remote-config", () => t(this.remoteConfig)) : t();
	}
	Fh(t) {
		const i = this._instance.__pending_remote_config_callbacks;
		if (i) return void i.push(t);
		const e = [t];
		this._instance.__pending_remote_config_callbacks = e;
		try {
			this._instance._send_request({
				method: "GET",
				url: this._instance.requestRouter.endpointFor("assets", `/array/${this._instance.config.token}/config`),
				batchKey: "remote_config",
				fireCallbackOnDrop: !0,
				callback: (t) => {
					this._instance.__pending_remote_config_callbacks = void 0, e.forEach((i) => i(t));
				}
			});
		} catch (t) {
			throw this._instance.__pending_remote_config_callbacks = void 0, t;
		}
	}
	load() {
		try {
			if (this.remoteConfig) return qa.info("Using preloaded remote config", this.remoteConfig), void this.Dh(this.remoteConfig);
			if (this._instance.Lh()) return void qa.warn("Remote config is disabled. Falling back to local config.");
			if (!this._instance.config.opt_in_site_apps) return void this.Fh((t) => {
				this.Dh(t.json, t);
			});
			this.Ph((t) => {
				if (!t) return qa.info("No config found after loading remote JS config. Falling back to JSON."), void this.Fh((t) => {
					this.Dh(t.json, t);
				});
				this.Dh(t);
			});
		} catch (t) {
			qa.error("Error loading remote config", t), this.Dh();
		}
	}
	Dh(t, i) {
		!t && i && (0 === i.statusCode ? i.error || qa.warn("Failed to fetch remote config from PostHog.") : qa.error("Failed to fetch remote config from PostHog."));
		try {
			this._instance.Dh(t ? {
				ok: !0,
				config: t
			} : { ok: !1 });
		} catch (t) {
			qa.error("Error applying remote config", t);
		}
		if (!1 !== (null == t ? void 0 : t.hasFeatureFlags) && !this._instance.config.advanced_disable_feature_flags_on_first_load) try {
			var e;
			null == (e = this._instance.featureFlags) || e.ensureFlagsLoaded();
		} catch (t) {
			qa.error("Error loading feature flags", t);
		}
	}
};
var Va = Uint8Array;
var Ga = Uint16Array;
var Ka = Uint32Array;
var Ja = new Va([
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	0,
	1,
	1,
	1,
	1,
	2,
	2,
	2,
	2,
	3,
	3,
	3,
	3,
	4,
	4,
	4,
	4,
	5,
	5,
	5,
	5,
	0,
	0,
	0,
	0
]);
var Ya = new Va([
	0,
	0,
	0,
	0,
	1,
	1,
	2,
	2,
	3,
	3,
	4,
	4,
	5,
	5,
	6,
	6,
	7,
	7,
	8,
	8,
	9,
	9,
	10,
	10,
	11,
	11,
	12,
	12,
	13,
	13,
	0,
	0
]);
var Qa = new Va([
	16,
	17,
	18,
	0,
	8,
	7,
	9,
	6,
	10,
	5,
	11,
	4,
	12,
	3,
	13,
	2,
	14,
	1,
	15
]);
var Xa = function(t, i) {
	for (var e = new Ga(31), s = 0; 31 > s; ++s) e[s] = i += 1 << t[s - 1];
	var n = new Ka(e[30]);
	for (s = 1; 30 > s; ++s) for (var r = e[s]; e[s + 1] > r; ++r) n[r] = r - e[s] << 5 | s;
	return [e, n];
};
var Za = Xa(Ja, 2);
var th = Za[1];
Za[0][28] = 258, th[258] = 28;
for (var ih = Xa(Ya, 0)[1], eh = new Ga(32768), sh = 0; 32768 > sh; ++sh) {
	var nh = (43690 & sh) >>> 1 | (21845 & sh) << 1;
	eh[sh] = ((65280 & (nh = (61680 & (nh = (52428 & nh) >>> 2 | (13107 & nh) << 2)) >>> 4 | (3855 & nh) << 4)) >>> 8 | (255 & nh) << 8) >>> 1;
}
var rh = function(t, i, e) {
	for (var s = t.length, n = 0, r = new Ga(i); s > n; ++n) ++r[t[n] - 1];
	var o, l = new Ga(i);
	for (n = 0; i > n; ++n) l[n] = l[n - 1] + r[n - 1] << 1;
	if (e) {
		o = new Ga(1 << i);
		var a = 15 - i;
		for (n = 0; s > n; ++n) if (t[n]) for (var h = n << 4 | t[n], u = i - t[n], c = l[t[n] - 1]++ << u, d = c | (1 << u) - 1; d >= c; ++c) o[eh[c] >>> a] = h;
	} else for (o = new Ga(s), n = 0; s > n; ++n) o[n] = eh[l[t[n] - 1]++] >>> 15 - t[n];
	return o;
};
var oh = new Va(288);
for (sh = 0; 144 > sh; ++sh) oh[sh] = 8;
for (sh = 144; 256 > sh; ++sh) oh[sh] = 9;
for (sh = 256; 280 > sh; ++sh) oh[sh] = 7;
for (sh = 280; 288 > sh; ++sh) oh[sh] = 8;
var lh = new Va(32);
for (sh = 0; 32 > sh; ++sh) lh[sh] = 5;
var ah = rh(oh, 9, 0);
var hh = rh(lh, 5, 0);
var uh = function(t) {
	return (t / 8 | 0) + (7 & t && 1);
};
var ch = function(t, i, e) {
	(null == i || 0 > i) && (i = 0), (null == e || e > t.length) && (e = t.length);
	var s = new (t instanceof Ga ? Ga : t instanceof Ka ? Ka : Va)(e - i);
	return s.set(t.subarray(i, e)), s;
};
var dh = function(t, i, e) {
	var s = i / 8 | 0;
	t[s] |= e <<= 7 & i, t[s + 1] |= e >>> 8;
};
var vh = function(t, i, e) {
	var s = i / 8 | 0;
	t[s] |= e <<= 7 & i, t[s + 1] |= e >>> 8, t[s + 2] |= e >>> 16;
};
var fh = function(t, i) {
	for (var e = [], s = 0; t.length > s; ++s) t[s] && e.push({
		s,
		f: t[s]
	});
	var n = e.length, r = e.slice();
	if (!n) return [new Va(0), 0];
	if (1 == n) {
		var o = new Va(e[0].s + 1);
		return o[e[0].s] = 1, [o, 1];
	}
	e.sort(function(t, i) {
		return t.f - i.f;
	}), e.push({
		s: -1,
		f: 25001
	});
	var l = e[0], a = e[1], h = 0, u = 1, c = 2;
	for (e[0] = {
		s: -1,
		f: l.f + a.f,
		l,
		r: a
	}; u != n - 1;) l = e[e[c].f > e[h].f ? h++ : c++], a = e[h != u && e[c].f > e[h].f ? h++ : c++], e[u++] = {
		s: -1,
		f: l.f + a.f,
		l,
		r: a
	};
	var d = r[0].s;
	for (s = 1; n > s; ++s) r[s].s > d && (d = r[s].s);
	var v = new Ga(d + 1), f = ph(e[u - 1], v, 0);
	if (f > i) {
		s = 0;
		var p = 0, _ = f - i, g = 1 << _;
		for (r.sort(function(t, i) {
			return v[i.s] - v[t.s] || t.f - i.f;
		}); n > s; ++s) {
			var m = r[s].s;
			if (i >= v[m]) break;
			p += g - (1 << f - v[m]), v[m] = i;
		}
		for (p >>>= _; p > 0;) {
			var y = r[s].s;
			i > v[y] ? p -= 1 << i - v[y]++ - 1 : ++s;
		}
		for (; s >= 0 && p; --s) {
			var b = r[s].s;
			v[b] == i && (--v[b], ++p);
		}
		f = i;
	}
	return [new Va(v), f];
};
var ph = function(t, i, e) {
	return -1 == t.s ? Math.max(ph(t.l, i, e + 1), ph(t.r, i, e + 1)) : i[t.s] = e;
};
var _h = function(t) {
	for (var i = t.length; i && !t[--i];);
	for (var e = new Ga(++i), s = 0, n = t[0], r = 1, o = function(t) {
		e[s++] = t;
	}, l = 1; i >= l; ++l) if (t[l] == n && l != i) ++r;
	else {
		if (!n && r > 2) {
			for (; r > 138; r -= 138) o(32754);
			r > 2 && (o(r > 10 ? r - 11 << 5 | 28690 : r - 3 << 5 | 12305), r = 0);
		} else if (r > 3) {
			for (o(n), --r; r > 6; r -= 6) o(8304);
			r > 2 && (o(r - 3 << 5 | 8208), r = 0);
		}
		for (; r--;) o(n);
		r = 1, n = t[l];
	}
	return [e.subarray(0, s), i];
};
var gh = function(t, i) {
	for (var e = 0, s = 0; i.length > s; ++s) e += t[s] * i[s];
	return e;
};
var mh = function(t, i, e) {
	var s = e.length, n = uh(i + 2);
	t[n] = 255 & s, t[n + 1] = s >>> 8, t[n + 2] = 255 ^ t[n], t[n + 3] = 255 ^ t[n + 1];
	for (var r = 0; s > r; ++r) t[n + r + 4] = e[r];
	return 8 * (n + 4 + s);
};
var yh = function(t, i, e, s, n, r, o, l, a, h, u) {
	dh(i, u++, e), ++n[256];
	for (var c = fh(n, 15), d = c[0], v = c[1], f = fh(r, 15), p = f[0], _ = f[1], g = _h(d), m = g[0], y = g[1], b = _h(p), w = b[0], S = b[1], E = new Ga(19), k = 0; m.length > k; ++k) E[31 & m[k]]++;
	for (k = 0; w.length > k; ++k) E[31 & w[k]]++;
	for (var x = fh(E, 7), T = x[0], P = x[1], C = 19; C > 4 && !T[Qa[C - 1]]; --C);
	var O, R, I, F, A = h + 5 << 3, M = gh(n, oh) + gh(r, lh) + o, j = gh(n, d) + gh(r, p) + o + 14 + 3 * C + gh(E, T) + (2 * E[16] + 3 * E[17] + 7 * E[18]);
	if (M >= A && j >= A) return mh(i, u, t.subarray(a, a + h));
	if (dh(i, u, 1 + (M > j)), u += 2, M > j) {
		O = rh(d, v, 0), R = d, I = rh(p, _, 0), F = p;
		var D = rh(T, P, 0);
		for (dh(i, u, y - 257), dh(i, u + 5, S - 1), dh(i, u + 10, C - 4), u += 14, k = 0; C > k; ++k) dh(i, u + 3 * k, T[Qa[k]]);
		u += 3 * C;
		for (var N = [m, w], L = 0; 2 > L; ++L) {
			var B = N[L];
			for (k = 0; B.length > k; ++k) dh(i, u, D[U = 31 & B[k]]), u += T[U], U > 15 && (dh(i, u, B[k] >>> 5 & 127), u += B[k] >>> 12);
		}
	} else O = ah, R = oh, I = hh, F = lh;
	for (k = 0; l > k; ++k) if (s[k] > 255) {
		var U;
		vh(i, u, O[257 + (U = s[k] >>> 18 & 31)]), u += R[U + 257], U > 7 && (dh(i, u, s[k] >>> 23 & 31), u += Ja[U]);
		var z = 31 & s[k];
		vh(i, u, I[z]), u += F[z], z > 3 && (vh(i, u, s[k] >>> 5 & 8191), u += Ya[z]);
	} else vh(i, u, O[s[k]]), u += R[s[k]];
	return vh(i, u, O[256]), u + R[256];
};
var bh = new Ka([
	65540,
	131080,
	131088,
	131104,
	262176,
	1048704,
	1048832,
	2114560,
	2117632
]);
var wh = new Va(0);
var $h = function() {
	for (var t = new Ka(256), i = 0; 256 > i; ++i) {
		for (var e = i, s = 9; --s;) e = (1 & e && 3988292384) ^ e >>> 1;
		t[i] = e;
	}
	return t;
}();
var Sh = function(t, i, e) {
	for (; e; ++i) t[i] = e, e >>>= 8;
};
function Eh(t, i) {
	void 0 === i && (i = {});
	var e = function() {
		var t = 4294967295;
		return {
			p(i) {
				for (var e = t, s = 0; i.length > s; ++s) e = $h[255 & e ^ i[s]] ^ e >>> 8;
				t = e;
			},
			d() {
				return 4294967295 ^ t;
			}
		};
	}(), s = t.length;
	e.p(t);
	var n, r, o, l, a, h, u = (l = 10 + ((n = i).filename && n.filename.length + 1 || 0), a = 8, function(t, i, e, s, n, r) {
		var o = t.length, l = new Va(s + o + 5 * (1 + Math.floor(o / 7e3)) + n), a = l.subarray(s, l.length - n), h = 0;
		if (!i || 8 > o) for (var u = 0; o >= u; u += 65535) {
			var c = u + 65535;
			o > c ? h = mh(a, h, t.subarray(u, c)) : (a[u] = r, h = mh(a, h, t.subarray(u, o)));
		}
		else {
			for (var d = bh[i - 1], v = d >>> 13, f = 8191 & d, p = (1 << e) - 1, _ = new Ga(32768), g = new Ga(p + 1), m = Math.ceil(e / 3), y = 2 * m, b = function(i) {
				return (t[i] ^ t[i + 1] << m ^ t[i + 2] << y) & p;
			}, w = new Ka(25e3), S = new Ga(288), E = new Ga(32), k = 0, x = 0, T = (u = 0, 0), P = 0, C = 0; o > u; ++u) {
				var O = b(u), R = 32767 & u, I = g[O];
				if (_[R] = I, g[O] = R, u >= P) {
					var F = o - u;
					if ((k > 7e3 || T > 24576) && F > 423) {
						h = yh(t, a, 0, w, S, E, x, T, C, u - C, h), T = k = x = 0, C = u;
						for (var A = 0; 286 > A; ++A) S[A] = 0;
						for (A = 0; 30 > A; ++A) E[A] = 0;
					}
					var M = 2, j = 0, D = f, N = R - I & 32767;
					if (F > 2 && O == b(u - N)) for (var L = Math.min(v, F) - 1, B = Math.min(32767, u), U = Math.min(258, F); B >= N && --D && R != I;) {
						if (t[u + M] == t[u + M - N]) {
							for (var z = 0; U > z && t[u + z] == t[u + z - N]; ++z);
							if (z > M) {
								if (M = z, j = N, z > L) break;
								var H = Math.min(N, z - 2), q = 0;
								for (A = 0; H > A; ++A) {
									var W = u - N + A + 32768 & 32767, V = W - _[W] + 32768 & 32767;
									V > q && (q = V, I = W);
								}
							}
						}
						N += (R = I) - (I = _[R]) + 32768 & 32767;
					}
					if (j) {
						w[T++] = 268435456 | th[M] << 18 | ih[j];
						var G = 31 & th[M], K = 31 & ih[j];
						x += Ja[G] + Ya[K], ++S[257 + G], ++E[K], P = u + M, ++k;
					} else w[T++] = t[u], ++S[t[u]];
				}
			}
			h = yh(t, a, r, w, S, E, x, T, C, u - C, h), r || (h = mh(a, h, wh));
		}
		return ch(l, 0, s + uh(h) + n);
	}(r = t, null == (o = i).level ? 6 : o.level, null == o.mem ? Math.ceil(1.5 * Math.max(8, Math.min(13, Math.log(r.length)))) : 12 + o.mem, l, a, !h)), c = u.length;
	return function(t, i) {
		var e = i.filename;
		if (t[0] = 31, t[1] = 139, t[2] = 8, t[8] = 2 > i.level ? 4 : 9 == i.level ? 2 : 0, t[9] = 3, 0 != i.mtime && Sh(t, 4, Math.floor(new Date(i.mtime || Date.now()) / 1e3)), e) {
			t[3] = 8;
			for (var s = 0; e.length >= s; ++s) t[s + 10] = e.charCodeAt(s);
		}
	}(u, i), Sh(u, c - 8, e.d()), Sh(u, c - 4, s), u;
}
var kh = !!o || !!r;
var xh = /* @__PURE__ */ new WeakMap();
var Th = (t) => xh.has(t);
var Ph = "text/plain";
var Ch = 0;
var Oh = !1;
var Rh = (t, i) => {
	const [e, s] = t.split("#"), [n, r] = e.split("?");
	if (!r) return t;
	const o = r.split("&").filter((t) => t.split("=")[0] !== i).join("&");
	return `${n}${o ? `?${o}` : ""}${s ? `#${s}` : ""}`;
};
var Ih = (t, i, e = !0) => {
	const s = t.indexOf("#"), n = -1 === s ? "" : t.slice(s), r = -1 === s ? t : t.slice(0, s), o = r.indexOf("?"), l = -1 === o ? r : r.slice(0, o), a = -1 === o ? "" : r.slice(o + 1), h = Ci({}, i), u = a.split("&").filter((t) => "" !== t).map((t) => {
		const i = t.indexOf("="), s = -1 === i ? t : t.slice(0, i), n = e ? h[s] : void 0;
		return delete h[s], A(n) ? t : `${s}=${n}`;
	}), c = function(t, i = "&") {
		let e, s;
		const n = [];
		return gr(t, function(t, i) {
			O(t) || O(i) || "undefined" === i || (e = encodeURIComponent(((t) => t instanceof File)(t) ? t.name : t.toString()), s = encodeURIComponent(i), n[n.length] = s + "=" + e);
		}), n.join(i);
	}(h);
	return c && u.push(c), `${u.length > 0 ? `${l}?${u.join("&")}` : l}${n}`;
};
var Fh = (t) => {
	if (t.Xo) return t.Xo;
	const { data: i, compression: e } = t;
	if (!i) return;
	if (e === p.GZipJS) {
		const t = Eh(function(t) {
			var i = t.length;
			if ("undefined" != typeof TextEncoder) return new TextEncoder().encode(t);
			for (var e = new Va(t.length + (t.length >>> 1)), s = 0, n = function(t) {
				e[s++] = t;
			}, r = 0; i > r; ++r) {
				if (s + 5 > e.length) {
					var o = new Va(s + 8 + (i - r << 1));
					o.set(e), e = o;
				}
				var l = t.charCodeAt(r);
				128 > l ? n(l) : 2048 > l ? (n(192 | l >>> 6), n(128 | 63 & l)) : l > 55295 && 57344 > l ? (n(240 | (l = 65536 + (1047552 & l) | 1023 & t.charCodeAt(++r)) >>> 18), n(128 | l >>> 12 & 63), n(128 | l >>> 6 & 63), n(128 | 63 & l)) : (n(224 | l >>> 12), n(128 | l >>> 6 & 63), n(128 | 63 & l));
			}
			return ch(e, 0, s);
		}(Xl(i)), { mtime: 0 });
		return {
			contentType: Ph,
			body: t.buffer.slice(t.byteOffset, t.byteOffset + t.byteLength),
			estimatedSize: t.byteLength
		};
	}
	if (e === p.Base64) {
		const e = function(t) {
			return t ? btoa(encodeURIComponent(t).replace(/%([0-9A-F]{2})/g, (t, i) => String.fromCharCode(parseInt(i, 16)))) : t;
		}(Xl(i)), s = "sendBeacon" === t.transport, n = s ? e : ((t) => "data=" + encodeURIComponent("string" == typeof t ? t : Xl(t)))(e);
		return {
			contentType: s ? Ph : "application/x-www-form-urlencoded",
			body: n,
			estimatedSize: new Blob([n]).size
		};
	}
	const s = Xl(i);
	return {
		contentType: "application/json",
		body: s,
		estimatedSize: new Blob([s]).size
	};
};
var Ah = (t) => {
	const i = () => "sendBeacon" === t.transport ? {
		url: Ih(t.url, { compression: p.Base64 }),
		encodedBody: Fh(Ci(Ci({}, t), {}, {
			compression: p.Base64,
			Xo: void 0
		}))
	} : {
		url: Rh(t.url, "compression"),
		encodedBody: Fh(Ci(Ci({}, t), {}, {
			compression: void 0,
			Xo: void 0
		}))
	};
	let e;
	try {
		e = Fh(t);
	} catch (e) {
		if (Pe(t.compression, Zl(t.url, "compression"))) return ts.error("Failed to gzip request body, sending uncompressed payload", e), i();
		throw e;
	}
	return e && Pe(t.compression, Zl(t.url, "compression")) && !((s = e.body) instanceof ArrayBuffer ? Te(new Uint8Array(s)) : ArrayBuffer.isView(s) && Te(new Uint8Array(s.buffer, s.byteOffset, s.byteLength))) ? (Oh = !0, i()) : {
		url: t.url,
		encodedBody: e
	};
	var s;
};
var Mh = (t) => {
	try {
		return Ah(t);
	} catch (e) {
		var i;
		ts.error(e), null == (i = t.callback) || i.call(t, {
			statusCode: 0,
			error: e
		});
		return;
	}
};
var jh = function() {
	var t = J(function* (t) {
		const i = yield function(t) {
			return je.apply(this, arguments);
		}(Xl(t.data), Ms.DEBUG, { rethrow: !0 });
		if (!i) return t;
		const e = yield i.arrayBuffer();
		return Ci(Ci({}, t), {}, { Xo: {
			contentType: Ph,
			body: e,
			estimatedSize: e.byteLength
		} });
	});
	return function(i) {
		return t.apply(this, arguments);
	};
}();
var Dh = (t) => bi("AbortError", "PostHog request timed out" + (t ? ` after ${t}ms` : ""));
var Nh = /Failed to fetch|NetworkError|Load failed/i;
var Lh = (t) => "TypeError" === (null == t ? void 0 : t.name) && Nh.test((null == t ? void 0 : t.message) || "");
var Bh = (t) => {
	try {
		const i = function(t, i = Date.now(), e = 3e5) {
			if ("string" != typeof t || !t) return;
			const s = t.trim(), n = /^\d+\s*,/.test(s) ? s.slice(0, s.indexOf(",")).trim() : s;
			if (/^\d+$/.test(n)) {
				const t = 1e3 * Math.min(Number(n), e / 1e3);
				return t > 0 ? t : void 0;
			}
			if (!/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*[ ,]/.test(n)) return;
			const r = /^\w{3} \w{3} /.test(n) ? n + " GMT" : n, o = Date.parse(r) - i;
			return Number.isFinite(o) && o > 0 ? Math.min(o, e) : void 0;
		}(t());
		return O(i) ? void 0 : Math.min(i, 3e4);
	} catch (t) {
		return;
	}
};
var Uh = (t) => {
	var i;
	const e = Mh(t);
	if (!e) return;
	const s = new o();
	xh.set(s, !0);
	const { url: n, encodedBody: r } = e;
	s.open(t.method || "GET", n, !0);
	const { contentType: l, body: a } = null != r ? r : {};
	gr(t.headers, function(t, i) {
		s.setRequestHeader(i, t);
	}), l && s.setRequestHeader("Content-Type", l), t.timeout && (s.timeout = t.timeout);
	let h = !1;
	s.ontimeout = () => {
		h = !0;
	}, s.onloadend = () => {
		var i;
		if (h) {
			var e;
			const i = Dh(t.timeout);
			ts.warn(i), null == (e = t.callback) || e.call(t, {
				statusCode: 0,
				error: i
			});
			return;
		}
		const n = {
			statusCode: s.status,
			text: s.responseText
		};
		if (200 === s.status) try {
			n.json = JSON.parse(s.responseText);
		} catch (t) {}
		null == (i = t.callback) || i.call(t, n, Bh(() => s.getResponseHeader("Retry-After")));
	}, null == (i = t.onSend) || i.call(t, n), s.send(a);
};
var zh = (t) => {
	const i = Mh(t);
	if (!i) return;
	const { url: e, encodedBody: s } = i, { contentType: n, body: o, estimatedSize: a } = null != s ? s : {}, h = new Headers();
	gr(t.headers, function(t, i) {
		h.append(i, t);
	}), n && h.append("Content-Type", n);
	let u = null, c = !1;
	if (l) {
		const i = new l();
		u = {
			signal: i.signal,
			timeout: setTimeout(() => {
				c = !0;
				try {
					i.abort(Dh(t.timeout));
				} catch (t) {
					v(t);
				}
			}, t.timeout)
		};
	}
	let d = !1;
	const v = (i) => {
		var e;
		d || (d = !0, c && "AbortError" === (null == i ? void 0 : i.name) || Lh(i) ? ts.warn(i) : ts.error(i), null == (e = t.callback) || e.call(t, {
			statusCode: 0,
			error: i
		}));
	};
	let f = 0;
	const p = () => {
		Ch -= f, f = 0, u && clearTimeout(u.timeout);
	};
	try {
		var _;
		const i = Ci({
			method: (null == t ? void 0 : t.method) || "GET",
			headers: h,
			referrerPolicy: "strict-origin",
			body: o,
			signal: null == u ? void 0 : u.signal
		}, t.fetchOptions);
		null == (_ = t.onSend) || _.call(t, e);
		const s = null != a ? a : O(o) ? 0 : void 0;
		i.keepalive = "POST" === i.method && !t.Ku && !1 !== i.keepalive && i.body === o && !O(s) && s >= 0 && 52428.8 > Ch + s, i.keepalive && (f = s, Ch += f), r(e, i).then((i) => i.text().then((e) => {
			var s;
			if (d) return;
			const n = {
				statusCode: i.status,
				text: e
			};
			if (200 === i.status) try {
				n.json = JSON.parse(e);
			} catch (t) {
				ts.error(t);
			}
			d = !0, p(), null == (s = t.callback) || s.call(t, n, Bh(() => i.headers.get("Retry-After")));
		})).catch((t) => {
			p(), v(t);
		}).finally(p);
	} catch (t) {
		p(), v(t);
	}
};
var Hh = (t) => {
	try {
		var i;
		const { url: s, encodedBody: n } = Ah(t), { contentType: o, body: l, estimatedSize: a } = null != n ? n : {};
		if (!l) return;
		const h = l instanceof Blob ? l : new Blob([l], { type: o });
		if (e.sendBeacon(s, h)) return;
		const u = x(t.data) ? t.data : null == (i = t.data) ? void 0 : i.batch;
		if (x(u) && u.length > 1 && (null != a ? a : 0) > 16384) {
			const i = Math.ceil(u.length / 2), e = (i) => x(t.data) ? i : Ci(Ci({}, t.data), {}, { batch: i });
			Hh(Ci(Ci({}, t), {}, { data: e(u.slice(0, i)) })), Hh(Ci(Ci({}, t), {}, { data: e(u.slice(i)) }));
			return;
		}
		ts.warn(`Beacon of ~${null != a ? a : 0} bytes was rejected by the browser, falling back to ${r ? "fetch" : "XHR"}`), r ? zh(Ci(Ci({}, t), {}, { Ku: !0 })) : Uh(t);
	} catch (t) {
		ts.warn("Beacon send failed", t);
	}
};
var qh = (t, i, e, s) => {
	const n = "query" === s ? "POST" === i ? "sent_at" : "_" : void 0;
	return Ih(e === p.GZipJS ? Rh(t, "compression") : t, Ci(Ci({}, n ? { [n]: Date.now().toString() } : {}), e === p.GZipJS ? {} : { compression: e }));
};
var Wh = (() => {
	const t = [];
	return r && t.push({
		transport: "fetch",
		method: zh
	}), o && t.push({
		transport: "XHR",
		method: Uh
	}), null != e && e.sendBeacon && t.push({
		transport: "sendBeacon",
		method: Hh
	}), t;
})();
var Vh = !kh && -1 === (null == h ? void 0 : h.indexOf("MSIE")) && -1 === (null == h ? void 0 : h.indexOf("Mozilla"));
function Gh(t, i, e) {
	var s, n, r, o;
	e && (i = Ci(Ci({}, i), {}, { callback: (t) => e(t) })), t.__loaded ? Vh ? t.__request_queue.push(i) : t.rateLimiter.isServerRateLimited(i.batchKey) ? i.fireCallbackOnDrop && (null == (r = i.callback) || r.call(i, { statusCode: 429 })) : (i.transport = i.transport || t.config.api_transport, i.headers = Ci(Ci({}, t.config.request_headers), i.headers), i.compression = "best-available" === i.compression ? null !== (s = t.compression) && void 0 !== s ? s : i.compressionFallback : i.compression, (O(t.config.disable_beacon) ? t.config.__preview_disable_beacon : t.config.disable_beacon) && (i.disableTransport = ["sendBeacon"]), i.fetchOptions = i.fetchOptions || t.config.fetch_options, null == (n = i.onDispatch) || n.call(i), ((t, i) => {
		var e, s, n;
		const r = Ci(Ci({}, t), {}, { callback: null != i ? i : (i) => {
			var e;
			return null == (e = t.callback) ? void 0 : e.call(t, i);
		} });
		r.timeout = r.timeout || 6e4;
		const o = null !== (e = r.transport) && void 0 !== e ? e : "fetch";
		"sendBeacon" === o && O(r.compression) && r.data && (r.compression = p.Base64), "POST" === r.method && r.data && ("capture-body" === r.timestampMode ? r.data = ((t) => {
			var i, e;
			const s = (x(t) ? t : [t]).map((t) => Ci(Ci({}, t), t.timestamp instanceof Date && !isNaN(t.timestamp.getTime()) ? { timestamp: t.timestamp.toISOString() } : {})), n = s[0];
			return {
				api_key: null !== (i = null == n || null == (e = n.properties) ? void 0 : e.token) && void 0 !== i ? i : null == n ? void 0 : n.token,
				batch: s,
				sent_at: (/* @__PURE__ */ new Date()).toISOString()
			};
		})(r.data) : "body" === r.timestampMode && (r.data = ((t, i = (/* @__PURE__ */ new Date()).toISOString()) => x(t) ? t.map((t) => Ci(Ci({}, t), {}, { sent_at: i })) : Ci(Ci({}, t), {}, { sent_at: i }))(r.data))), r.url = qh(r.url, r.method, r.compression, r.timestampMode);
		const l = Wh.filter((t) => !r.disableTransport || !t.transport || !r.disableTransport.includes(t.transport)), h = null !== (s = null == (n = function(t, i) {
			for (let e = 0; t.length > e; e++) if (i(t[e])) return t[e];
		}(l, (t) => t.transport === o)) ? void 0 : n.method) && void 0 !== s ? s : l[0].method;
		if (!h) throw new Error("No available transport method");
		const u = (t) => {
			try {
				h(t);
			} catch (t) {
				var i;
				Lh(t) ? ts.warn(t) : ts.error(t), null == (i = r.callback) || i.call(r, {
					statusCode: 0,
					error: t
				});
			}
		};
		"sendBeacon" !== o && !r.preferSyncCompression && r.data && r.compression === p.GZipJS && a && "undefined" != typeof Promise && !Oh ? jh(r).then((t) => {
			u(t);
		}).catch((i) => {
			if (Ce(i)) return Oh = !0, void u(Ci(Ci({}, r), {}, {
				compression: void 0,
				url: qh(t.url, t.method, void 0, t.timestampMode)
			}));
			((t) => {
				if (!t || "object" != typeof t) return !1;
				const i = "name" in t ? String(t.name) : "";
				return Ce(t) || i === xe;
			})(i) && (Oh = !0), u(r);
		}) : u(r);
	})(i, (s, n) => {
		var r, o, l;
		t.rateLimiter.checkForLimiting(s), 400 > s.statusCode && 0 !== s.statusCode || null == (r = (o = t.config).on_request_error) || r.call(o, s), e ? e(s, n) : null == (l = i.callback) || l.call(i, s);
	})) : i.fireCallbackOnDrop && (null == (o = i.callback) || o.call(i, { statusCode: 0 }));
}
var Kh = class {
	constructor(t, i) {
		this.Nh = !0, this.jh = [], this.qh = Z((null == i ? void 0 : i.flush_interval_ms) || 3e3, 250, 5e3, ts.createLogger("flush interval"), 3e3), this.Bh = t;
	}
	enqueue(t) {
		this.jh.push(t), this.zh || this.Hh();
	}
	unload() {
		this.Uh(), this.Wh().forEach((t) => {
			this.Vh(Ci(Ci({}, t), {}, { callback: void 0 }), "sendBeacon");
		});
	}
	flush() {
		this.Nh || (this.Uh(), this.Wh().forEach((t) => {
			this.Vh("capture-body" === t.timestampMode ? Ci(Ci({}, t), {}, { preferSyncCompression: !0 }) : t);
		}));
	}
	enable() {
		this.Nh = !1, this.Hh();
	}
	Hh() {
		this.Nh || (this.zh = setTimeout(() => {
			this.Uh(), this.Gh();
		}, this.qh));
	}
	Gh() {
		if (this.jh.length > 0) {
			const t = this.Qh();
			for (const i in t) this.Vh(t[i]);
		}
	}
	Wh() {
		const t = Object.values(this.Qh());
		return [...t.filter((t) => "capture-body" === t.timestampMode), ...t.filter((t) => "capture-body" !== t.timestampMode)];
	}
	Vh(t, i) {
		try {
			this.Bh(t, i);
		} catch (t) {
			ts.error(t);
		}
	}
	Uh() {
		clearTimeout(this.zh), this.zh = void 0;
	}
	Qh() {
		const t = {}, i = {};
		gr(this.jh, (e) => {
			var s;
			const n = e, r = ((n ? n.batchKey : null) || n.url) + (n.batchGroup ? `:${n.batchGroup}` : "");
			O(t[r]) && (t[r] = Ci(Ci({}, n), {}, {
				data: [],
				callback: void 0,
				fireCallbackOnDrop: void 0
			}), i[r] = []), null == (s = t[r].data) || s.push(n.data), n.callback && i[r].push(n.callback);
		});
		for (const e in i) {
			const s = i[e];
			s.length && (t[e].callback = (t) => {
				for (const i of s) i(t);
			});
		}
		return this.jh = [], t;
	}
};
var Jh = (t, i, e) => {
	try {
		i(...e);
	} catch (i) {
		ts.critical(`Error in "${t}" event listener`, i);
	}
};
var Yh = class {
	on(t, i) {
		return this.El[t] || (this.El[t] = []), this.El[t].push(i), () => {
			this.El[t] = this.El[t].filter((t) => t !== i);
		};
	}
	emit(t, i) {
		for (const e of this.El[t] || []) Jh(t, e, [i]);
		for (const e of this.El["*"] || []) Jh(t, e, [t, i]);
	}
	constructor() {
		this.El = {};
	}
};
var Qh = is("[SessionId]");
var Xh = 864e5;
function Zh(t) {
	var i;
	return "reload" === (null == (i = t.activation) ? void 0 : i.navigationType);
}
var tu = class {
	on(t, i) {
		return this.Jh.on(t, i);
	}
	constructor(t, i, e) {
		var s;
		if (this.Zh = null, this.Kh = null, this.Yh = [], this.Xh = void 0, this.ed = !1, this.Jh = new Yh(), this.nd = (t, i) => !(!j(t) || !j(i)) && Math.abs(t - i) > this.sessionTimeoutMs, !t.persistence) throw new Error("SessionIdManager requires a PostHogPersistence instance");
		if ("always" === t.config.cookieless_mode) throw new Error("SessionIdManager cannot be used with cookieless_mode=\"always\"");
		this.Y = t.config, this.sd = t.persistence, this.ri = void 0, this.Ge = void 0, this._sessionStartTimestamp = null, this.rd = void 0, this._sessionActivityTimestamp = null, this.od = i || Ar, this.ld = e || Ar;
		const n = this.Y.persistence_name || this.Y.token;
		if (this._sessionTimeoutMs = 1e3 * Z(this.Y.session_idle_timeout_seconds || 1800, 60, 36e3, Qh.createLogger("session_idle_timeout_seconds"), 1800), t.register({ $configured_session_timeout_ms: this._sessionTimeoutMs }), this.ad(), this.ud = "ph_" + n + "_window_id", this.hd = "ph_" + n + "_primary_window_exists", this.dd()) {
			const t = eo.$e(this.ud), i = eo.$e(this.hd);
			t && !i ? this.ri = t : eo.Ae(this.ud), eo.Te(this.hd, !0);
		}
		null != (s = this.Y.bootstrap) && s.sessionID && this.setBootstrapSessionId(this.Y.bootstrap.sessionID), this.fd();
	}
	get sessionTimeoutMs() {
		return this._sessionTimeoutMs;
	}
	onSessionId(t) {
		return O(this.Yh) && (this.Yh = []), this.Yh.push(t), this.Ge && t(this.Ge, this.ri), () => {
			this.Yh = this.Yh.filter((i) => i !== t);
		};
	}
	dd() {
		return "memory" !== this.Y.persistence && !this.sd.ao && eo.Ce();
	}
	vd(t) {
		t !== this.ri && (this.ri = t, this.dd() && eo.Te(this.ud, t));
	}
	pd() {
		return this.ri ? this.ri : this.dd() ? eo.$e(this.ud) : null;
	}
	gd(t) {
		const i = this.Zh;
		return !F(i) && !F(t) && 5e3 > Math.abs(t - i);
	}
	md(t, i, e) {
		const s = i !== this._sessionActivityTimestamp, n = !(t !== this.Ge || e !== this._sessionStartTimestamp);
		this._sessionStartTimestamp = e, this._sessionActivityTimestamp = i, this.Ge = t, n && !s || n && this.gd(i) || (this.Zh = i, this.sd.register({ [Hn]: [
			i,
			t,
			e
		] }));
	}
	yd() {
		var t;
		const i = null == (t = this.Y) ? void 0 : t.persistence_save_debounce_ms;
		return j(i) && i > 0;
	}
	bd() {
		this.yd() ? this.sd.refreshKey(Hn) : (this.sd.flush(), this.sd.load());
	}
	_d() {
		var t;
		if (F(this._sessionActivityTimestamp) || this._sessionActivityTimestamp === this.Zh) return;
		this.bd();
		const [, i, e] = this.wd();
		i === this.Ge && e === this._sessionStartTimestamp && (this.Zh = this._sessionActivityTimestamp, this.sd.register({ [Hn]: [
			this._sessionActivityTimestamp,
			null !== (t = this.Ge) && void 0 !== t ? t : null,
			this._sessionStartTimestamp
		] }), this.sd.flush());
	}
	kd(t = this.wd()[0]) {
		const i = j(t) ? t : 0, e = j(this._sessionActivityTimestamp) ? this._sessionActivityTimestamp : 0;
		return Math.max(i, e);
	}
	Sd(t) {
		return this.bd(), this.nd(t, this.kd());
	}
	wd() {
		const t = this.sd.props[Hn];
		return x(t) && 2 === t.length && t.push(t[0]), t || [
			0,
			null,
			0
		];
	}
	peekSessionAndWindowId() {
		var t;
		const i = this.sd.props[Hn], e = Date.now();
		if ("always" !== this.Y.cookieless_mode && !this.rd && this.ri && this.Ge && x(i) && i[1] === this.Ge && j(this._sessionStartTimestamp) && Math.abs(e - this._sessionStartTimestamp) <= Xh && !this.nd(e, this.kd(null !== (t = i[0]) && void 0 !== t ? t : 0))) return {
			sessionId: this.Ge,
			windowId: this.ri
		};
	}
	resetSessionId() {
		this.Zh = null, this.rd = void 0, clearTimeout(this.xd), this.xd = void 0, this.md(null, null, null);
	}
	setBootstrapSessionId(t, i = !1) {
		const e = ((t, i = (/* @__PURE__ */ new Date()).getTime()) => {
			try {
				const e = ((t) => {
					const i = t.replace(/-/g, "");
					if (32 !== i.length) throw new Error("Not a valid UUID");
					if ("7" !== i[12]) throw new Error("Not a UUIDv7");
					return parseInt(i.substring(0, 12), 16);
				})(t);
				return e > i + 6e4 ? void Qh.error("Bootstrap sessionID cannot be in the future") : e;
			} catch (t) {
				Qh.error("Invalid sessionID in bootstrap", t);
				return;
			}
		})(t);
		return !O(e) && (i ? this.rd = {
			sessionId: t,
			sessionStartTimestamp: e
		} : this.md(t, (/* @__PURE__ */ new Date()).getTime(), e), !0);
	}
	destroy() {
		this.ed = !0, this._d(), clearTimeout(this.xd), this.xd = void 0, this.Xh && t && (t.removeEventListener(cr, this.Xh, { capture: !1 }), t.removeEventListener("pageswap", this.Xh), this.Xh = void 0), this.Yh = [];
	}
	fd() {
		this.Xh = (t) => {
			("pageswap" !== t.type || Zh(t)) && (this._d(), this.dd() && eo.Ae(this.hd));
		}, kr(t, "pageswap", this.Xh), kr(t, cr, this.Xh, { capture: !1 });
	}
	checkAndGetSessionAndWindowId(t = !1, i = null, e = !1) {
		if ("always" === this.Y.cookieless_mode) throw new Error("checkAndGetSessionAndWindowId should not be called with cookieless_mode=\"always\"");
		const s = i || (/* @__PURE__ */ new Date()).getTime(), n = this.Ge;
		if (e) this.Kh = s;
		else if (F(this.Kh) || this.Kh > s || s - this.Kh >= 1e3) {
			var r, o;
			null == (r = (o = this.sd).syncCookieProperties) || r.call(o), this.Kh = s;
		}
		let [, l, a] = this.wd();
		const h = !O(n) && l !== n, u = this.kd();
		let c = this.pd();
		const d = this.rd, v = !!d && (d.sessionStartTimestamp > s + 6e4 || s - d.sessionStartTimestamp > Xh), f = d ? v : j(a) && Math.abs(s - a) > Xh;
		let p = !1, _ = h, g = !l || !!d;
		const m = l;
		let y = !g && !t && this.nd(s, u);
		if (y && (y = this.Sd(s), y || Qh.info("cross-tab refresh kept the session alive", { sessionId: l }), [, l, a] = this.wd(), y || (g = !l || !!d)), g || y || f) {
			_ = !1;
			const t = d && !v;
			l = t ? d.sessionId : this.od(), c = this.ld(), Qh.info("new session ID assigned", {
				sessionId: l,
				windowId: c,
				bootstrapped: !!t,
				changeReason: {
					noSessionId: g,
					activityTimeout: y,
					sessionPastMaximumLength: f
				}
			}), a = t ? d.sessionStartTimestamp : s, this.rd = void 0, p = !0;
		} else c || (c = this.ld(), p = !0), _ = _ || l !== m, _ && (Qh.info("adopted cross-tab session id", {
			sessionId: l,
			windowId: c
		}), p = !0);
		const b = j(u) && t && !f ? u : s, w = j(a) ? a : (/* @__PURE__ */ new Date()).getTime();
		this.vd(c), this.md(l, b, w), t || this.ad();
		const S = {
			noSessionId: g,
			activityTimeout: y,
			sessionPastMaximumLength: f,
			crossTabAdoption: _
		};
		return p && this.Yh.forEach((t) => t(l, c, S)), {
			sessionId: l,
			windowId: c,
			sessionStartTimestamp: w,
			changeReason: p ? S : void 0,
			lastActivityTimestamp: u
		};
	}
	ad() {
		this.ed || (clearTimeout(this.xd), this.xd = setTimeout(() => {
			if (!this.ed) if (this.Sd((/* @__PURE__ */ new Date()).getTime())) {
				const t = this.Ge;
				this.resetSessionId(), this.Jh.emit("forcedIdleReset", { idleSessionId: t });
			} else this.ad();
		}, 1.1 * this.sessionTimeoutMs));
	}
};
var iu = 18e5;
function eu(t, i) {
	const e = i - t;
	return e >= 0 && iu >= e;
}
var su = class {
	get $d() {
		const { token: t, persistence_name: i } = this._instance.config;
		return "ph_replay_retry_" + JSON.stringify([t, i || t]);
	}
	Cd(t = !1) {
		var i;
		const { config: e, consent: s, persistence: n } = this._instance;
		return "always" !== e.cookieless_mode && !e.disable_persistence && (t || "memory" !== e.persistence && !e.disable_session_recording) && !1 === (null == n ? void 0 : n.ao) && !s.isOptedOut() && !e.before_send && !(null == (i = e.session_recording) ? void 0 : i.selectMaskingFn);
	}
	clearReplayRetries() {
		this.Td++, this.jh = this.jh.filter(({ requestOptions: t }) => "recordings" !== t.batchKey), this.clearStoredReplayHandoff();
	}
	Md() {
		clearTimeout(this.Id), this.Id = void 0, this.Ed = void 0;
	}
	clearStoredReplayHandoff() {
		this.Md(), eo.Ae(this.$d);
	}
	Ad(t) {
		var i, e;
		if (this.Rd = !0, !this.Cd()) return void this.clearStoredReplayHandoff();
		const s = null !== (i = this.Ed) && void 0 !== i ? i : eo.$e(this.$d);
		if (this.clearStoredReplayHandoff(), !(s && t.batchGroup && s.batchGroup === t.batchGroup && s.url === t.url && M(s.savedAt) && eu(s.savedAt, Date.now()) && M(s.retryAt) && M(s.retriesPerformedSoFar) && s.retriesPerformedSoFar >= 1 && 10 >= s.retriesPerformedSoFar && x(t.data) && x(s.data) && s.data.length)) return;
		const n = null == (e = t.data[0]) ? void 0 : e.properties;
		n && s.data.every((t) => {
			var i, e, s, r;
			return P(t) && "$snapshot" === t.event && R(t.uuid) && (null == (i = t.properties) ? void 0 : i.token) === n.token && (null == (e = t.properties) ? void 0 : e.distinct_id) === n.distinct_id && (null == (s = t.properties) ? void 0 : s.$session_id) === n.$session_id && (null == (r = t.properties) ? void 0 : r.$window_id) === n.$window_id;
		}) && (this.jh.push({
			retryAt: s.retryAt,
			savedAt: s.savedAt,
			requestOptions: Ci(Ci({}, t), {}, {
				callback: void 0,
				data: s.data,
				retriesPerformedSoFar: s.retriesPerformedSoFar
			})
		}), this.Od());
	}
	constructor(t) {
		if (this._instance = t, this.Pd = !1, this.Fd = 3e3, this.jh = [], this.Rd = !1, this.Td = 0, this.Dd = (t) => {
			var i;
			if (!Zh(t) || !this.jh.length || !this.Cd()) return;
			const e = null == (i = this._instance.sessionManager) ? void 0 : i.peekSessionAndWindowId();
			if (!e) return;
			const s = this._instance.get_distinct_id(), n = Date.now();
			for (const { retryAt: t, requestOptions: i, savedAt: r } of this.jh) {
				if (!O(r) && !eu(r, n)) continue;
				const { batchKey: o, batchGroup: l, url: a, data: h, retriesPerformedSoFar: u, callback: c } = i;
				if ("recordings" === o && l && x(h) && h.length && !c && h.every((t) => {
					var i, n, r;
					return "$snapshot" === t.event && (null == (i = t.properties) ? void 0 : i.distinct_id) === s && (null == (n = t.properties) ? void 0 : n.$session_id) === e.sessionId && (null == (r = t.properties) ? void 0 : r.$window_id) === e.windowId;
				}) && h.some(({ properties: t }) => {
					const i = t.$snapshot_data;
					return x(i) && i.some((t) => 2 === (null == t ? void 0 : t.type));
				})) return void io(this.$d, {
					batchGroup: l,
					url: Rh(a, "retry_count"),
					data: h,
					retriesPerformedSoFar: u,
					retryAt: t,
					savedAt: null != r ? r : n
				}, 262144);
			}
		}, this.jh = [], this.Ld = !0, this.Cd(!0)) {
			const t = eo.$e(this.$d), i = Date.now(), e = this.Cd(), s = M(null == t ? void 0 : t.savedAt) && eu(t.savedAt, i);
			(!e || t && !s) && this.clearStoredReplayHandoff(), !e && s && (this.Ed = t, this.Id = setTimeout(() => this.Md(), t.savedAt + iu - i));
		} else this.clearStoredReplayHandoff();
		this.resume();
	}
	resume() {
		if (!O(t) && "onLine" in t.navigator) {
			if (this.Ld = t.navigator.onLine, this.Nd) return;
			this.Nd = () => {
				this.Ld = !0, this.Gh();
			}, this.jd = () => {
				this.Ld = !1;
			}, kr(t, "pageswap", this.Dd), kr(t, "online", this.Nd), kr(t, "offline", this.jd);
		}
	}
	get length() {
		return this.jh.length;
	}
	retriableRequest(t, i, e) {
		const s = t.retriesPerformedSoFar, n = Ci({}, t);
		delete n.retriesPerformedSoFar, this.Rd || "recordings" !== n.batchKey || i || this.Ad(n), j(s) && (n.url = Ih(n.url, { retry_count: s }));
		const r = this.Td;
		Gh(this._instance, i ? Ci(Ci({}, n), {}, { transport: i }) : n, (t, i) => {
			var o;
			if ("recordings" !== n.batchKey || r === this.Td) {
				if (200 !== t.statusCode && (400 > t.statusCode || t.statusCode >= 500)) {
					if ((0 === t.statusCode ? 3 : 10) > (null != s ? s : 0)) return void this.xl(Ci({ retriesPerformedSoFar: s }, n), i, e);
					0 === t.statusCode && ts.warn(`Request failed before receiving an HTTP response; this can happen due to network issues, CORS, browser blocking, or ad blockers. Stopped retrying after ${null != s ? s : 0} retries.`);
				}
				null == (o = n.callback) || o.call(n, t);
			}
		});
	}
	xl(t, i, e) {
		const s = t.retriesPerformedSoFar || 0;
		t.retriesPerformedSoFar = s + 1;
		const n = Math.max(function(t) {
			const i = 3e3 * Math.pow(2, t), e = i / 2, s = Math.min(iu, i), n = (Math.random() - .5) * (s - e);
			return Math.ceil(s + n);
		}(s), null != i ? i : 0), r = Date.now() + n;
		this.jh.push({
			retryAt: r,
			requestOptions: t,
			savedAt: e
		});
		let o = `Enqueued failed request for retry in ${n}`;
		navigator.onLine || (o += " (Browser is offline)"), ts.warn(o), this.Od();
	}
	Od() {
		this.Pd || (this.Pd = !0, this.qd());
	}
	qd() {
		if (this.Bd && clearTimeout(this.Bd), 0 === this.jh.length) return this.Pd = !1, void (this.Bd = void 0);
		this.Bd = setTimeout(() => {
			this.Ld && this.jh.length > 0 && this.Gh(), this.qd();
		}, this.Fd);
	}
	Gh() {
		const t = Date.now(), i = [], e = this.jh.filter((e) => t > e.retryAt || (i.push(e), !1));
		if (this.jh = i, e.length > 0) for (const { requestOptions: t, savedAt: i } of e) this.retriableRequest(t, void 0, i);
	}
	unload() {
		this.Md(), this.Bd && (clearTimeout(this.Bd), this.Bd = void 0), this.Pd = !1, O(t) || (t.removeEventListener("pageswap", this.Dd), this.Nd && (t.removeEventListener("online", this.Nd), this.Nd = void 0), this.jd && (t.removeEventListener("offline", this.jd), this.jd = void 0));
		for (const { requestOptions: t } of this.jh) try {
			this._instance._send_request(Ci(Ci({}, t), {}, {
				callback: x(t.data) ? void 0 : t.callback,
				transport: "sendBeacon"
			}));
		} catch (t) {
			ts.error(t);
		}
		this.jh = [];
	}
};
var nu = class {
	constructor(t) {
		this._instance = t, this.zd = !1, this.Hd = () => {
			if (this.zd) {
				var t;
				const i = this.scrollElement();
				if (!i) return;
				this.zd = !1, i.scrollHeight !== (null == (t = this.Ud) ? void 0 : t.maxContentHeight) && (this.Ud = void 0);
			}
			this.Wd();
		}, this.Vd = () => {
			const t = this.scrollElement();
			t && (t !== this.Gd && $i(() => this.Qd()), this.Ud && t.scrollHeight !== this.Ud.maxContentHeight && this._instance.is_capturing() && this.Hd());
		}, this.Wd = () => {
			var t, i, e, s;
			this.Ud || (this.Ud = {});
			const n = this.scrollElement(), r = this.scrollY(), o = n ? Math.max(0, n.scrollHeight - n.clientHeight) : 0, l = r + ((null == n ? void 0 : n.clientHeight) || 0), a = (null == n ? void 0 : n.scrollHeight) || 0;
			this.Ud.lastScrollY = Math.ceil(r), this.Ud.maxScrollY = Math.max(r, null !== (t = this.Ud.maxScrollY) && void 0 !== t ? t : 0), this.Ud.maxScrollHeight = Math.max(o, null !== (i = this.Ud.maxScrollHeight) && void 0 !== i ? i : 0), this.Ud.lastContentY = l, this.Ud.maxContentY = Math.max(l, null !== (e = this.Ud.maxContentY) && void 0 !== e ? e : 0), this.Ud.maxContentHeight = Math.max(a, null !== (s = this.Ud.maxContentHeight) && void 0 !== s ? s : 0);
		};
	}
	get Jd() {
		return this._instance.config.scroll_root_selector;
	}
	getContext() {
		return this.Ud;
	}
	resetContext() {
		const t = this.Ud;
		return this.Ud = void 0, this.zd = !0, setTimeout(this.Wd, 0), $i(() => this.Qd()), t;
	}
	Qd() {
		var i, e;
		const s = null == t ? void 0 : t.ResizeObserver;
		if (this._instance.config.disable_scroll_properties || !s) return;
		const n = this.scrollElement();
		if (!n) return;
		this.Zd = null !== (i = this.Zd) && void 0 !== i ? i : new s(this.Vd), this.Zd.disconnect(), this.Zd.observe(n), this.Gd = n;
		const r = null == t || null == (e = t.document) ? void 0 : e.body;
		!this.Jd && r && this.Zd.observe(r);
	}
	startMeasuringScrollPosition() {
		kr(t, "scroll", this.Hd, { capture: !0 }), kr(t, "scrollend", this.Hd, { capture: !0 }), kr(t, "resize", this.Hd);
	}
	scrollElement() {
		if (this.Jd) {
			const e = x(this.Jd) ? this.Jd : [this.Jd];
			for (const s of e) {
				var i;
				const e = null == t || null == (i = t.document) ? void 0 : i.querySelector(s);
				if (e) return e;
			}
			return;
		}
		var e;
		return null == t || null == (e = t.document) ? void 0 : e.documentElement;
	}
	Kd(i) {
		var e, s;
		const n = "y" === i ? "scrollTop" : "scrollLeft";
		if (this.Jd) {
			const t = this.scrollElement();
			return t && t[n] || 0;
		}
		return t ? "y" === i ? t.scrollY || t.pageYOffset || (null == (e = t.document) || null == (e = e.documentElement) ? void 0 : e.scrollTop) || 0 : t.scrollX || t.pageXOffset || (null == (s = t.document) || null == (s = s.documentElement) ? void 0 : s.scrollLeft) || 0 : 0;
	}
	scrollY() {
		return this.Kd("y");
	}
	scrollX() {
		return this.Kd("x");
	}
};
var ru = (t) => da(null == t ? void 0 : t.config.mask_personal_data_properties, null == t ? void 0 : t.config.custom_personal_data_properties, null == t ? void 0 : t.config.disable_capture_url_hashes);
var ou = class {
	constructor(t, i, e, s) {
		this.ii = (t) => {
			const i = this.Yd();
			if (i && i.sessionId === t) return;
			const e = {
				sessionId: t,
				props: this.Xd(this._instance)
			};
			this.sd.register({ [Yn]: e });
		}, this._instance = t, this.tf = i, this.sd = e, this.Xd = s || ru, this.tf.onSessionId(this.ii);
	}
	Yd() {
		return this.sd.props[Yn];
	}
	getSetOnceProps() {
		var t;
		const i = null == (t = this.Yd()) ? void 0 : t.props;
		return i ? "r" in i ? va(i, this._instance.config.disable_capture_url_hashes, this._instance.config.mask_personal_data_properties, this._instance.config.custom_personal_data_properties) : {
			$referring_domain: i.referringDomain,
			$pathname: i.initialPathName,
			utm_source: i.utm_source,
			utm_campaign: i.utm_campaign,
			utm_medium: i.utm_medium,
			utm_content: i.utm_content,
			utm_term: i.utm_term
		} : {};
	}
	getSessionProps() {
		const t = {};
		return gr(wr(this.getSetOnceProps()), (i, e) => {
			"$current_url" === e && (e = "url"), t[`$session_entry_${b(e)}`] = i;
		}), t;
	}
};
var lu = Object.freeze([
	"2026-08-30",
	"2026-08-29",
	"2026-06-25",
	"2026-05-30",
	"2026-01-30",
	"2025-11-30",
	"2025-05-24"
]);
var au = function(t, i) {
	if (!t) return !1;
	const e = t.userAgent;
	if (e && X(e, i)) return !0;
	try {
		const e = null == t ? void 0 : t.userAgentData;
		if ((null == e ? void 0 : e.brands) && e.brands.some((t) => X(null == t ? void 0 : t.brand, i))) return !0;
	} catch (t) {}
	return !!t.webdriver;
};
function hu() {
	return (hu = J(function* () {
		const t = null == e ? void 0 : e.userAgentData;
		if (null == t ? void 0 : t.getHighEntropyValues) try {
			const i = yield t.getHighEntropyValues(["model"]), e = null == i ? void 0 : i.model;
			return R(e) && e.length > 0 ? e : void 0;
		} catch (t) {
			ts.info("Unable to resolve $device_model from userAgentData.getHighEntropyValues", t);
			return;
		}
	})).apply(this, arguments);
}
function uu(t, i, e) {
	return Xl({
		distinct_id: t,
		userPropertiesToSet: i,
		userPropertiesToSetOnce: e
	});
}
var cu = "custom";
var du = "i.posthog.com";
var vu = /^\/static\//;
var fu = [
	"/s/",
	"/e/",
	"/i/",
	"/api/conversations/v1/widget/"
];
var pu = class {
	constructor(t) {
		this.ef = {}, this.instance = t;
	}
	get apiHost() {
		const t = this.instance.config.api_host.trim().replace(/\/$/, "");
		return "https://app.posthog.com" === t ? "https://us.i.posthog.com" : t;
	}
	get flagsApiHost() {
		const t = this.instance.config.flags_api_host;
		return t ? t.trim().replace(/\/$/, "") : this.apiHost;
	}
	get uiHost() {
		var t;
		let i = null == (t = this.instance.config.ui_host) ? void 0 : t.replace(/\/$/, "");
		return i || (i = this.apiHost.replace(`.${du}`, ".posthog.com")), "https://app.posthog.com" === i ? "https://us.posthog.com" : i;
	}
	get region() {
		return this.ef[this.apiHost] || (this.ef[this.apiHost] = /https:\/\/(app|us|us-assets)(\.i)?\.posthog\.com/i.test(this.apiHost) ? "us" : /https:\/\/(eu|eu-assets)(\.i)?\.posthog\.com/i.test(this.apiHost) ? "eu" : cu), this.ef[this.apiHost];
	}
	if(t) {
		if (!vu.test(t)) return;
		const i = this.instance.config.asset_host;
		return "string" == typeof i && i.trim().replace(/\/$/, "") || void 0;
	}
	nf(t) {
		const i = Hl(t);
		return i ? i.protocol + "//" + i.host + i.pathname : void 0;
	}
	sf(t, i, e) {
		if ("ui" === t) return e;
		let s = e;
		const n = this.instance.config.rewriteRequestPath;
		if (n) {
			var r;
			const t = (null == (r = Hl(e)) ? void 0 : r.href) || e;
			s = n(new URL(t)).toString();
		}
		if (n && "api" === t && fu.some((t) => 0 === i.indexOf(t))) {
			const t = this.nf(s);
			if (t) {
				const i = this.apiHost;
				let e = this.rf;
				(null == e ? void 0 : e.apiHost) === i && e.rewriteRequestPath === n || (e = {
					apiHost: i,
					rewriteRequestPath: n,
					urls: /* @__PURE__ */ new Set()
				}, this.rf = e), e.urls.add(t);
			}
		}
		return s;
	}
	isIngestionEndpoint(t) {
		const i = this.rf, e = this.nf(t);
		return (null == i ? void 0 : i.apiHost) === this.apiHost && i.rewriteRequestPath === this.instance.config.rewriteRequestPath && !!e && i.urls.has(e);
	}
	endpointFor(t, i = "") {
		if (i && (i = "/" === i[0] ? i : `/${i}`), "ui" === t) return this.sf(t, i, this.uiHost + i);
		if ("flags" === t) return this.sf(t, i, this.flagsApiHost + i);
		if ("assets" === t) {
			const e = this.if(i);
			if (e) return this.sf(t, i, `${e}${i}`);
		}
		if (this.region === cu) return this.sf(t, i, this.apiHost + i);
		const e = du + i;
		switch (t) {
			case "assets": return this.sf(t, i, `https://${this.region}-assets.${e}`);
			case "api": return this.sf(t, i, `https://${this.region}.${e}`);
		}
	}
};
var _u = is("[Surveys]");
var gu = (t) => {
	try {
		const i = ((t) => ((t, i) => `seenSurvey_${function(t) {
			return t.current_iteration && t.current_iteration > 0 ? `${t.id}_${t.current_iteration}` : t.id;
		}(i)}`)(0, t))(t);
		if (localStorage.getItem(i)) return;
		localStorage.setItem(i, "true");
	} catch (t) {
		_u.error("Failed to persist survey seen state", t);
	}
};
var mu = [
	Aa.Popover,
	Aa.Widget,
	Aa.API
];
var yu = {
	ignoreConditions: !1,
	ignoreDelay: !1,
	displayType: Ba.Popover
};
var bu = is("[PostHog ExternalIntegrations]");
var wu = {
	intercom: "intercom-integration",
	crispChat: "crisp-chat-integration"
};
var $u = class {
	constructor(t) {
		this._instance = t;
	}
	oc(t, i) {
		var e;
		null == (e = rs(this._instance)) || e(this._instance, t, (t) => {
			if (t) return bu.error("failed to load script", t);
			i();
		});
	}
	startIfEnabledOrStop() {
		var t;
		for (const [n, r] of Object.entries(null !== (t = this._instance.config.integrations) && void 0 !== t ? t : {})) {
			var i, e, s;
			r && !(null == (i = c.__PosthogExtensions__) || null == (i = i.integrations) ? void 0 : i[n]) && this.oc(wu[n], () => {
				var t;
				null == (t = c.__PosthogExtensions__) || null == (t = t.integrations) || null == (t = t[n]) || t.start(this._instance);
			}), !r && null != (e = c.__PosthogExtensions__) && null != (e = e.integrations) && e[n] && (null == (s = c.__PosthogExtensions__) || null == (s = s.integrations) || null == (s = s[n]) || s.stop());
		}
	}
};
var Su = class {
	constructor(t) {
		this.disabled = !1 === t;
		const i = P(t) ? t : {};
		this.thresholdPx = i.threshold_px || 30, this.timeoutMs = i.timeout_ms || 1e3, this.clickCount = i.click_count || 3, this.clicks = [], this.lastTarget = null, this.lastTimestamp = 0;
	}
	isRageClick(t, i, e, s) {
		if (this.disabled) return !1;
		const n = function(t) {
			var i;
			if (typeof Node > "u" || !(t instanceof Element)) return null;
			const e = null == (i = Object.getOwnPropertyDescriptor(Node.prototype, "parentNode")) ? void 0 : i.get;
			if (!e) return null;
			let s = t;
			for (; s && 1 === s.nodeType;) {
				if ("label" === s.localName) return s;
				s = e.call(s);
			}
			return null;
		}(this.lastTarget), r = !!n && !!s && n.control === s && 50 > e - this.lastTimestamp;
		if (this.lastTarget = null != s ? s : null, this.lastTimestamp = e, r) return !1;
		const o = this.clicks[this.clicks.length - 1];
		if (o && Math.abs(t - o.x) + Math.abs(i - o.y) < this.thresholdPx && this.timeoutMs > e - o.timestamp) {
			if (this.clicks.push({
				x: t,
				y: i,
				timestamp: e
			}), this.clicks.length === this.clickCount) return !0;
		} else this.clicks = [{
			x: t,
			y: i,
			timestamp: e
		}];
		return !1;
	}
};
var Eu = () => typeof window > "u" ? void 0 : window;
var ku = () => typeof document > "u" ? void 0 : document;
var xu = "$copy_autocapture";
var Tu = [
	"password",
	"hidden",
	"file",
	"checkbox",
	"button",
	"submit",
	"reset",
	"image"
];
var Pu = is("[AutoCapture]");
function Cu(t, i) {
	return i.length > t ? i.slice(0, t) + "..." : i;
}
function Ou(t) {
	if (t.previousElementSibling) return t.previousElementSibling;
	let i = t;
	do
		i = i.previousSibling;
	while (i && !ao(i));
	return i;
}
function Ru(t, { e: i, maskAllElementAttributes: e, maskAllText: s, elementAttributeIgnoreList: n, elementsChainAsString: r, disableCaptureUrlHashes: o }) {
	var l, a;
	if (!ao(t)) return { props: {} };
	const h = [t], u = /* @__PURE__ */ new Set([t]);
	let c = t;
	for (; !ho(c, "body") && 1e3 > h.length;) {
		const t = c.assignedSlot || c.parentNode, i = co(t) ? t.host : t && ao(t) ? t : null;
		if (!i || u.has(i)) break;
		u.add(i), h.push(i), c = i;
	}
	const d = "click" === i.type && "http://www.w3.org/2000/svg" === t.namespaceURI ? h.findIndex((t) => ho(t, "button") || ho(t, "a")) : -1;
	d > 0 && (s = s || h.slice(0, d + 1).some((t) => !Qo(t) || Xo(t)));
	const v = [], f = {};
	let p, _ = !1, g = !1;
	if (gr(h, (t) => {
		const i = Qo(t);
		if (i && ho(t, "a") && !Xo(t) && !e && !(null == n ? void 0 : n.includes("href"))) {
			const e = t.getAttribute("href");
			_ = !!(i && e && $l(e)) && (o ? wi(e) : e);
		}
		m(po(t), "ph-no-capture") && (g = !0), v.push(function(t, i, e, s, n = !1) {
			var r;
			const o = t.tagName.toLowerCase(), l = { tag_name: o };
			wo.indexOf(o) > -1 && !e && (l.$el_text = "a" === o.toLowerCase() || "button" === o.toLowerCase() ? Cu(1024, Sl(t)) : Cu(1024, go(t)));
			const a = po(t);
			!i && !(null == s ? void 0 : s.includes("class")) && a.length > 0 && $l(null !== (r = t.getAttribute("class")) && void 0 !== r ? r : "") && (l.classes = a.filter(function(t) {
				return "" !== t;
			}));
			const h = Xo(t);
			gr(zo(t) ? [] : t.attributes, function(t) {
				var e;
				if ((!h || -1 !== [
					"name",
					"id",
					"class",
					"aria-label"
				].indexOf(t.name)) && !(null == s ? void 0 : s.includes(t.name)) && !i && $l(t.value) && (!R(e = t.name) || "_ngcontent" !== e.substring(0, 10) && "_nghost" !== e.substring(0, 7))) {
					let i = t.value;
					"class" === t.name && (i = vo(i).join(" ")), l["attr__" + t.name] = Cu(1024, "href" === t.name && n ? wi(i) : i);
				}
			});
			let u = 1, c = 1, d = t;
			for (; d = Ou(d);) u++, d.tagName === t.tagName && c++;
			return l.nth_child = u, l.nth_of_type = c, l;
		}(t, e, s, n, o)), gr(function(t) {
			if (!Qo(t)) return {};
			const i = {};
			return gr(t.attributes, function(t) {
				if (t.name && 0 === t.name.indexOf("data-ph-capture-attribute")) {
					const e = t.name.replace("data-ph-capture-attribute-", ""), s = t.value;
					e && s && $l(s) && (i[e] = s);
				}
			}), i;
		}(t), (t, i) => {
			({}).hasOwnProperty.call(f, i) || (f[i] = t);
		});
	}), g) return {
		props: {},
		explicitNoCapture: g
	};
	if (d > 0 && (t = h[d], v.splice(0, d)), s || (v[0].$el_text = ho(t, "a") || ho(t, "button") ? Sl(t) : go(t)), _) {
		var y, b;
		v[0].attr__href = _;
		const t = null == (y = Hl(_)) ? void 0 : y.host, i = null == (b = Eu()) || null == (b = b.location) ? void 0 : b.host;
		t && i && t !== i && (p = _);
	}
	return {
		props: mr((S = i.type, {
			$event_type: S,
			$ce_version: 1
		}), r ? {} : { $elements: v }, { $elements_chain: (w = v, x(w) ? function(t) {
			return t.map((t) => {
				var i, e;
				let s = "";
				if (t.tag_name && (s += t.tag_name), t.attr_class) {
					t.attr_class.sort();
					for (const i of t.attr_class) s += `.${i.replace(/"/g, "")}`;
				}
				const n = Ci(Ci(Ci(Ci({}, t.text ? { text: t.text } : {}), {}, {
					"nth-child": null !== (i = t.nth_child) && void 0 !== i ? i : 0,
					"nth-of-type": null !== (e = t.nth_of_type) && void 0 !== e ? e : 0
				}, t.href ? { href: t.href } : {}), t.attr_id ? { attr_id: t.attr_id } : {}), t.attributes), r = {};
				return yr(n).sort(([t], [i]) => function(t, i) {
					return i > t ? -1 : t > i ? 1 : 0;
				}(t, i)).forEach(([t, i]) => r[kl(t.toString())] = kl(i.toString())), s += ":", s += yr(r).map(([t, i]) => `${t}="${i}"`).join(""), s;
			}).join(";");
		}(function(t) {
			return t.map((t) => {
				var i, e;
				const s = {
					text: null == (i = t.$el_text) ? void 0 : i.slice(0, 400),
					tag_name: t.tag_name,
					href: null == (e = t.attr__href) ? void 0 : e.slice(0, 2048),
					attr_class: xl(t),
					attr_id: t.attr__id,
					nth_child: t.nth_child,
					nth_of_type: t.nth_of_type,
					attributes: {}
				};
				return yr(t).filter(([t]) => 0 === t.indexOf("attr__")).forEach(([t, i]) => s.attributes[t] = i), s;
			});
		}(w)) : "") }, (null == (l = v[0]) ? void 0 : l.$el_text) ? { $el_text: null == (a = v[0]) ? void 0 : a.$el_text } : {}, p && "click" === i.type ? { $external_click_url: p } : {}, f),
		target: t
	};
	var w, S;
}
var Iu = "autocapture";
var Fu = class {
	Eu() {
		this.Au = void 0, clearTimeout(this.Ru), this.Ru = void 0;
	}
	Ou(t) {
		var i;
		if (!Qo(t)) return !0;
		const e = null !== (i = this.Pu().css_selector_ignorelist) && void 0 !== i ? i : ko, s = /* @__PURE__ */ new Set();
		let n = t;
		for (; n;) {
			if (s.size >= 1e3 || s.has(n)) return !0;
			s.add(n);
			const t = n, i = po(t);
			if (m(i, "ph-no-capture") || m(i, "ph-sensitive") || Xo(t) || e.some((i) => $o(t, i))) return !0;
			const r = n.assignedSlot || n.parentNode;
			n = co(r) ? r.host : r && ao(r) ? r : null;
		}
		return !1;
	}
	Fu(t) {
		if (!this.isEnabled || "pointercancel" === t.type) return void this.Eu();
		if ("pointerdown" === t.type) {
			var i;
			this.Eu();
			const e = bo(t);
			t.isPrimary && 0 === t.button && !t.ctrlKey && e && ao(e) && (this.Au = {
				target: e,
				excluded: this.Ou(e),
				id: t.pointerId,
				x: t.clientX,
				y: t.clientY,
				released: !1,
				distinctId: null == (i = this.Xa) ? void 0 : i.distinctId
			});
			return;
		}
		const e = this.Au;
		e && (t.pointerId !== e.id || Math.abs(t.clientX - e.x) > 5 || Math.abs(t.clientY - e.y) > 5 ? this.Eu() : "pointerup" === t.type && (e.released = !0, this.Ru = setTimeout(() => this.Eu(), 0)));
	}
	Du(t) {
		var i;
		const e = this.Au;
		this.Eu();
		const s = bo(t);
		if ((null == e ? void 0 : e.released) && e.target.isConnected && e.distinctId === (null == (i = this.Xa) ? void 0 : i.distinctId) && t.pointerId === e.id && (t.detail > 0 || "touch" === t.pointerType || "pen" === t.pointerType) && 0 === t.button && 5 >= Math.abs(t.clientX - e.x) && 5 >= Math.abs(t.clientY - e.y) && s && (ho(s, "html") || ho(s, "body"))) {
			var n, r, o;
			if (e.excluded) return null;
			const t = null !== (n = this.Pu().css_selector_ignorelist) && void 0 !== n ? n : ko;
			return [
				s,
				null == (r = ku()) ? void 0 : r.documentElement,
				null == (o = ku()) ? void 0 : o.body
			].some((i) => {
				if (!i) return !1;
				const e = po(i);
				return m(e, "ph-no-capture") || m(e, "ph-sensitive") || !Qo(i) || Xo(i) || t.some((t) => $o(i, t));
			}) ? null : e.target;
		}
	}
	constructor(t) {
		this.iu = t, this.name = Iu, this.Lu = !1, this.Nu = null, this.ju = !1, this.qu = /* @__PURE__ */ new Map(), this.Bu = !1, this.Y = {
			enabled: !1,
			rageclick: !1,
			maskAllElementAttributes: !1,
			maskAllText: !1,
			disableCaptureUrlHashes: !1,
			remoteRequestsDisabled: !1
		}, this.mo = !1, this.iu.refresh(this.Y), this.rageclicks = new Su(this.Y.rageclick), this.zu = null;
	}
	setup(t) {
		this.Hu(), this.Xa = t;
		const i = t.onRemoteConfig(this.onRemoteConfig.bind(this));
		this.mo ? i.dispose() : (this.vu = i, this.startIfEnabled());
	}
	dispose() {
		var t;
		this.mo || (this.mo = !0, this.Xa = void 0, null == (t = this.vu) || t.dispose(), this.vu = void 0, this.qu.clear(), this.zu = null, this.Uu());
	}
	Pu() {
		return this.iu.refresh(this.Y), this.Y;
	}
	Hu() {
		var t, i;
		return this.Pu(), this.Y.url_allowlist = null == (t = this.Y.url_allowlist) ? void 0 : t.map((t) => new RegExp(t)), this.Y.url_ignorelist = null == (i = this.Y.url_ignorelist) ? void 0 : i.map((t) => new RegExp(t)), this.Y;
	}
	Wu() {
		const t = Eu(), i = ku();
		if (!this.isBrowserSupported()) return void Pu.info("Disabling Automatic Event Collection because this browser is not supported");
		if (!t || !i) return;
		this.Vu = t, this.Gu = i;
		const e = this.Qu = (i) => {
			i = i || (null == t ? void 0 : t.event);
			try {
				if ("blur" === i.type) return void this.Eu();
				if (0 === i.type.indexOf("pointer")) return void this.Fu(i);
				const t = "click" === i.type ? this.Du(i) : void 0;
				if (F(t)) return;
				this.Ju(i, "$autocapture", t);
			} catch (t) {
				Pu.error("Failed to capture event", t);
			}
		};
		if (kr(t, "blur", e), kr(i, "submit", e, { capture: !0 }), kr(i, "change", e, { capture: !0 }), kr(i, "click", e, { capture: !0 }), gr([
			"pointerdown",
			"pointermove",
			"pointerup",
			"pointercancel"
		], (t) => {
			kr(i, t, e, { capture: !0 });
		}), this.Pu().capture_copied_text) {
			const e = this.Zu = (i) => {
				i = i || (null == t ? void 0 : t.event);
				try {
					this.Ju(i, xu);
				} catch (t) {
					Pu.error("Failed to capture clipboard event", t);
				}
			};
			kr(i, "copy", e, { capture: !0 }), kr(i, "cut", e, { capture: !0 }), kr(i, "paste", e, { capture: !0 });
		}
	}
	Uu() {
		const t = this.Vu, i = this.Gu;
		this.Eu(), this.Qu && (t?.removeEventListener("blur", this.Qu), gr([
			"pointerdown",
			"pointermove",
			"pointerup",
			"pointercancel"
		], (t) => {
			i?.removeEventListener(t, this.Qu, !0);
		}), i?.removeEventListener("submit", this.Qu, !0), i?.removeEventListener("change", this.Qu, !0), i?.removeEventListener("click", this.Qu, !0), this.Qu = void 0), this.Zu && (i?.removeEventListener("copy", this.Zu, !0), i?.removeEventListener("cut", this.Zu, !0), i?.removeEventListener("paste", this.Zu, !0), this.Zu = void 0), this.Vu = void 0, this.Gu = void 0, this.Lu = !1;
	}
	startIfEnabled() {
		this.isEnabled || this.Eu(), !this.mo && this.Xa && this.isEnabled && !this.Lu && (this.Wu(), this.Lu = !0);
	}
	onRemoteConfig(t) {
		if (this.mo) return;
		if (this.ju = !0, !t.ok) return void this.startIfEnabled();
		const i = t.config;
		i.elementsChainAsString && (this.Bu = i.elementsChainAsString);
		const e = i.autocapture_opt_out;
		var s;
		D(e) && (null == (s = this.Xa) || s.kv.set("$autocapture_disabled_server_side", e), this.Nu = e), this.startIfEnabled();
	}
	setElementSelectors(t, i = this) {
		if (this.mo) return;
		t.size ? this.qu.set(i, new Set(t)) : this.qu.delete(i);
		const e = /* @__PURE__ */ new Set();
		this.qu.forEach((t) => {
			t.forEach((t) => e.add(t));
		}), this.zu = e;
	}
	getElementSelectors(t, i) {
		var e;
		const s = [];
		return null == (e = this.zu) || e.forEach((e) => {
			var n;
			(null == (n = ku()) ? void 0 : n.querySelectorAll(e))?.forEach((n) => {
				t !== n && i !== n || m(s, e) || s.push(e);
			});
		}), s;
	}
	get isEnabled() {
		var t, i;
		if (this.mo) return !1;
		const e = null == (t = this.Xa) ? void 0 : t.kv.get("$autocapture_disabled_server_side"), s = this.Nu, n = this.Pu();
		if (!n.remoteRequestsDisabled && !this.ju) return !1;
		const r = n.remoteRequestsDisabled && !this.ju;
		if (F(s) && !D(e) && !r) return !1;
		const o = null !== (i = this.Nu) && void 0 !== i ? i : !!e;
		return !!n.enabled && !o;
	}
	Ju(t, i = "$autocapture", e) {
		if (!this.isEnabled) return void this.Eu();
		let s = e || bo(t);
		uo(s) && (s = s.parentNode || null);
		const n = this.Hu();
		var r;
		"$autocapture" === i && "click" === t.type && t instanceof MouseEvent && n.rageclick && null != (r = this.rageclicks) && r.isRageClick(t.clientX, t.clientY, t.timeStamp || (/* @__PURE__ */ new Date()).getTime(), s) && Lo(s, n.rageclick) && this.Ju(t, "$rageclick", e);
		const o = i === xu, l = o ? Ci(Ci({}, n), {}, { dom_event_allowlist: void 0 }) : n;
		if (s && function(t, i, e, s, n, r) {
			var o;
			const l = typeof window > "u" ? void 0 : window;
			if (!l || Bo(t)) return !1;
			if ((null == e ? void 0 : e.url_allowlist) && !fo(e.url_allowlist, r)) return !1;
			if ((null == e ? void 0 : e.url_ignorelist) && fo(e.url_ignorelist, r)) return !1;
			if (null == e ? void 0 : e.dom_event_allowlist) {
				const t = e.dom_event_allowlist;
				if (t && !t.some((t) => i.type === t)) return !1;
			}
			const { parentIsUsefulElement: a, targetElementList: h, isComplete: u } = Uo(t, s);
			if (!u) return !1;
			if (!function(t, i) {
				const e = null == i ? void 0 : i.element_allowlist;
				if (O(e)) return !0;
				for (const i of t) if (e.some((t) => i.tagName.toLowerCase() === t)) return !0;
				return !1;
			}(h, e)) return !1;
			if (!So(h, null == e ? void 0 : e.css_selector_allowlist)) return !1;
			if (So(h, null !== (o = null == e ? void 0 : e.css_selector_ignorelist) && void 0 !== o ? o : ko)) return !1;
			try {
				const e = l.getComputedStyle(t);
				if (e && "pointer" === e.getPropertyValue("cursor") && "click" === i.type) return !0;
			} catch (t) {}
			const c = t.tagName.toLowerCase();
			switch (c) {
				case "html": return !1;
				case "form": return (n || ["submit"]).indexOf(i.type) >= 0;
				case "input":
				case "select":
				case "textarea": return (n || ["change", "click"]).indexOf(i.type) >= 0;
				default: return a ? (n || ["click"]).indexOf(i.type) >= 0 : (n || ["click"]).indexOf(i.type) >= 0 && (wo.indexOf(c) > -1 || "true" === t.getAttribute("contenteditable"));
			}
		}(s, t, l, o, o ? [
			"copy",
			"cut",
			"paste"
		] : void 0, { config: { get_current_url: n.getCurrentUrl } })) {
			var a;
			const { props: e, explicitNoCapture: r, target: o } = Ru(s, {
				e: t,
				maskAllElementAttributes: n.maskAllElementAttributes,
				maskAllText: n.maskAllText,
				elementAttributeIgnoreList: n.element_attribute_ignorelist,
				elementsChainAsString: this.Bu,
				disableCaptureUrlHashes: n.disableCaptureUrlHashes
			});
			if (r) return !1;
			const l = this.getElementSelectors(s, o);
			if (l && l.length > 0 && (e.$element_selectors = l), i === xu) {
				const i = t.type || "clipboard";
				if ("paste" !== i) {
					var h, u;
					if (zo(s)) return !1;
					const t = null == (h = Eu()) ? void 0 : h.getSelection(), i = null == t ? void 0 : t.toString(), n = A(d = i) ? null : _o(d).trim();
					if (!n || t && function(t) {
						const i = /* @__PURE__ */ new Set();
						for (let e = 0; (t.rangeCount || 0) > e; e++) {
							const s = t.getRangeAt(e), n = Go(s.startContainer);
							if (n && zo(n)) return !0;
							if (s.collapsed) {
								const { startContainer: t, startOffset: e } = s;
								if (qo(Jo(t) ? t : t.childNodes[e] || t, i)) return !0;
								continue;
							}
							const r = Ko(s.endContainer, s.endOffset);
							for (let t = Ko(s.startContainer, s.startOffset, !0); t && t !== r; t = t.firstChild || Yo(t)) if (qo(t, i)) return !0;
						}
						return !1;
					}(t)) return !1;
					e.$selected_content = n, e.$clipboard_text_length = null !== (u = null == i ? void 0 : i.length) && void 0 !== u ? u : 0;
				}
				e.$copy_type = i;
			}
			if ("$autocapture" === i && "change" === t.type && n.capture_value_css_selector_allowlist && !n.maskAllText && (ho(c = s, "input") ? !m(Tu, c.type) : ho(c, "textarea") || ho(c, "select") && !c.multiple) && function(t, i) {
				var e;
				if (!Qo(t)) return !1;
				const s = null !== (e = i.css_selector_ignorelist) && void 0 !== e ? e : ko, n = /* @__PURE__ */ new Set();
				let r = t;
				for (ho(t, "select") && (r = t.options[t.selectedIndex] || t); r;) {
					const t = r, i = po(t);
					if (n.size >= 1e3 || n.has(r) || m(i, "ph-sensitive") || m(i, "ph-no-capture") || s.some((i) => $o(t, i))) return !1;
					n.add(r);
					const e = r.assignedSlot || r.parentNode;
					r = co(e) ? e.host : e && ao(e) ? e : null;
				}
				return !0;
			}(s, n) && !s.querySelector(".ph-no-capture, .ph-sensitive")) {
				const t = n.capture_value_css_selector_allowlist;
				let i = !1;
				try {
					i = T(t) ? !!t(s) : x(t) && t.some((t) => $o(s, t));
				} catch (t) {
					Pu.error("capture_value_css_selector_allowlist threw", t);
				}
				i && (e.$input_value = s.value);
			}
			return null == (a = this.Xa) || a.capture(i, e), !0;
		}
		var c, d;
	}
	isBrowserSupported() {
		var t;
		return T(null == (t = ku()) ? void 0 : t.querySelectorAll);
	}
};
var Au = "featureFlags";
var Mu = "logs";
var ju = () => {
	var i;
	return (null == t || null == (i = t.performance) ? void 0 : i.now) ? t.performance.now() : Date.now();
};
var Du = [];
var Nu = [
	50,
	75,
	100,
	150,
	200,
	300,
	400,
	500,
	750,
	1e3,
	1500,
	2e3,
	3e3,
	5e3,
	1e4
];
var Lu = [
	5,
	10,
	25,
	...Nu
];
var Bu = (t) => t.every((i, e) => i && (0 === e || i >= t[e - 1]));
var Uu = class {
	constructor(t) {
		this._instance = t;
	}
	initialize() {}
	get(t) {
		const i = this._instance.persistence;
		if ("string" == typeof t) return null == i ? void 0 : i.get_property(t);
		const e = {};
		for (const s of t) {
			const t = null == i ? void 0 : i.get_property(s);
			O(t) || (e[s] = t);
		}
		return e;
	}
	set(t, i) {
		var e;
		null == (e = this._instance.persistence) || e.register("string" == typeof t ? { [t]: i } : t);
	}
	remove(t) {
		var i;
		null == (i = this._instance.persistence) || i.unregister(t);
	}
};
var zu = class {
	constructor(t) {
		this.instance = t, this.$ = ts, this.kv = new Uu(t), this.onSession = (t) => Ua(this.instance.onSessionId((i) => {
			try {
				t(i);
			} catch (t) {
				this.$.error("Browser extension session listener failed", t);
			}
		})), this.onEvent = (t) => Ua(this.instance._addCaptureHook((i, e) => {
			if (e) try {
				t({
					event: i,
					properties: e.properties
				});
			} catch (t) {
				this.$.error("Browser extension event listener failed", t);
			}
		})), this.onRemoteConfig = (t) => {
			const i = (i) => {
				try {
					t(i);
				} catch (t) {
					this.$.error("Browser extension remote config listener failed", t);
				}
			}, e = this.instance.ts.on("extensionsRemoteConfig", i);
			return this.instance.es && i(this.instance.es), Ua(e);
		};
	}
	get logger() {
		return this.$;
	}
	get distinctId() {
		return this.instance.get_distinct_id();
	}
	get anonymousId() {
		var t;
		return null !== (t = this.instance.get_property("$device_id")) && void 0 !== t ? t : this.distinctId;
	}
	get deviceId() {
		const t = this.instance.get_property(In);
		return "string" == typeof t ? t : void 0;
	}
	get library() {
		return {
			name: Ms.LIB_NAME,
			version: Ms.LIB_VERSION
		};
	}
	get initialPersonProperties() {
		var t, i;
		return null !== (t = null == (i = this.instance.persistence) ? void 0 : i.get_initial_props()) && void 0 !== t ? t : {};
	}
	get groups() {
		return this.instance.getGroups();
	}
	get session() {
		try {
			var t, i, e, s, n;
			const r = null == (t = this.instance.sessionManager) ? void 0 : t.checkAndGetSessionAndWindowId(!0);
			return {
				sessionId: null !== (i = null == r ? void 0 : r.sessionId) && void 0 !== i ? i : "",
				windowId: null !== (e = null == r ? void 0 : r.windowId) && void 0 !== e ? e : "",
				sessionStartTimestamp: null !== (s = null == r ? void 0 : r.sessionStartTimestamp) && void 0 !== s ? s : 0,
				lastActivityTimestamp: null !== (n = null == r ? void 0 : r.lastActivityTimestamp) && void 0 !== n ? n : 0
			};
		} catch (t) {
			return {
				sessionId: "",
				windowId: "",
				sessionStartTimestamp: 0,
				lastActivityTimestamp: 0
			};
		}
	}
	get isOptedOut() {
		return this.instance.has_opted_out_capturing();
	}
	get canCapture() {
		return T(this.instance.is_capturing) ? this.instance.is_capturing() : !this.isOptedOut;
	}
	get isRateLimited() {
		var t;
		return !!(null == (t = this.instance.rateLimiter) ? void 0 : t.isClientRateLimited);
	}
	get projectToken() {
		return this.instance.config.token;
	}
	getExtension(t) {
		let i;
		switch (t) {
			case Au:
			case "featureFlagsCommon":
				i = this.instance.featureFlags;
				break;
			case Mu:
				i = this.instance.logs;
				break;
			case "surveys":
				i = this.instance.surveys;
				break;
			case Iu: i = this.instance.autocapture;
		}
		return i;
	}
	capture(t, i, e) {
		if (!e) return this.ns(this.instance.capture(t, i));
		const s = Ci(Ci({
			timestamp: e.timestamp,
			uuid: e.uuid,
			$set: e.set,
			$set_once: e.setOnce
		}, "unload" === e.delivery ? {
			transport: "sendBeacon",
			send_instantly: !0
		} : {}), "immediate" === e.delivery ? { send_instantly: !0 } : {});
		return this.ns(this.instance.capture(t, i, s));
	}
	ns(t) {
		var i;
		return !O(t) || !(null == (i = this.instance.rateLimiter) ? void 0 : i.lastEventRateLimited);
	}
	registerDynamicEventProperties(t) {
		return Ua(this.instance.rs(t));
	}
	sendRequest(i) {
		var e = this;
		return J(function* (i, s = {}) {
			var n;
			const r = null !== (n = s.target) && void 0 !== n ? n : "api", o = s.query ? Ih(i, s.query) : i, l = e.instance.requestRouter.endpointFor(r, o), a = {
				method: s.method,
				url: l,
				data: s.body,
				headers: s.headers,
				timeout: s.timeoutMs,
				fireCallbackOnDrop: !0,
				transport: s.transport,
				compression: s.compression,
				compressionFallback: "flags" === s.target && "best-available" === s.compression ? p.Base64 : void 0,
				timestampMode: s.sentAt
			};
			return "api" === r && "/i/v1/logs" === i && (a.batchKey = "logs"), "sendBeacon" === s.transport ? (e.instance._send_request(a), { statusCode: 202 }) : new Promise((i) => {
				var s;
				if (a.callback = i, "flags" === r && (null == (s = e.instance.config.metrics) ? void 0 : s.flags)) {
					let s, n;
					a.onDispatch = () => {
						s = ju();
					}, a.onSend = (i) => {
						n = ((i) => {
							try {
								return ((i) => {
									var e;
									const s = null == t ? void 0 : t.PerformanceObserver, n = null == (e = Hl(i)) ? void 0 : e.href;
									if (!s || !n) return;
									const r = ju(), o = {
										name: n,
										before: Infinity,
										inFlight: !0
									};
									let l, a, h, u = Infinity, c = !1;
									const d = () => {
										c || (c = !0, clearTimeout(h), p.disconnect(), Du.splice(Du.indexOf(o), 1));
									};
									let v = !1;
									const f = (t) => {
										for (const i of t) {
											const t = i.startTime;
											i.name !== n || (v ? r >= t : r > t) || t >= o.before || l && t >= l.startTime || (l = i);
										}
										if (l && a && u >= l.startTime) {
											const t = a;
											d(), t(l);
										}
									}, p = new s((t) => f(t.getEntriesByName(n, "resource")));
									p.observe({ entryTypes: ["resource"] });
									for (const t of Du) t.name === n && (t.before = Math.min(t.before, r), v = v || t.inFlight);
									return Du.push(o), {
										take(t, i) {
											c || (u = t, o.inFlight = !1, a = i, h = setTimeout(d, 5e3), T(p.takeRecords) && f(p.takeRecords()));
										},
										stop: d
									};
								})(i);
							} catch (t) {
								return;
							}
						})(i);
					}, a.callback = (t) => {
						if (i(t), O(s)) return;
						const r = s, o = ju();
						try {
							const i = ((t, i) => {
								var e, s;
								const n = i.statusCode || void 0, r = { "server.address": (null !== (e = null == (s = Hl(t)) ? void 0 : s.hostname) && void 0 !== e ? e : t).replace(/^\[(.*)\]$/, "$1") };
								n && (r["http.response.status_code"] = n);
								const o = ((t, i) => t ? 400 > t ? void 0 : String(t) : "AbortError" === (null == i ? void 0 : i.name) ? "timeout" : "_OTHER")(n, i.error);
								o && (r["error.type"] = o);
								const l = zl();
								return l && (r["client.timezone"] = l), r;
							})(l, t);
							if (e.ss("posthog.flags.request.duration", o - r, Nu, i), t.statusCode && n) return void n.take(o, (t) => e.ls(t, r, o, i));
						} catch (t) {
							ts.error("Failed to record the /flags request timing", t);
						}
						n?.stop();
					};
				}
				e.instance._send_request(a);
			});
		}).apply(this, arguments);
	}
	ls(t, i, e, s) {
		if (t.responseEnd >= t.startTime) try {
			const n = Math.min(t.responseEnd, e);
			this.ss("posthog.flags.request.pre_send_duration", t.startTime - i, Lu, s), this.ss("posthog.flags.request.network_duration", n - t.startTime, Nu, s), this.ss("posthog.flags.request.main_thread_duration", e - n, Lu, s), this.us(t, n, s);
		} catch (t) {
			ts.error("Failed to record the /flags request timing split", t);
		}
	}
	us(t, i, e) {
		const { startTime: s, fetchStart: n, domainLookupStart: r, domainLookupEnd: o, connectStart: l, connectEnd: a, secureConnectionStart: h, requestStart: u, responseStart: c, nextHopProtocol: d } = t;
		if (t.workerStart > 0 || !Bu([
			s,
			n,
			r,
			o,
			l,
			a,
			u,
			c,
			i
		]) || h && !Bu([
			l,
			h,
			a
		])) return;
		const v = o - r, f = a - l, p = Ci(Ci({}, e), {}, { "posthog.connection.reused": a === n });
		d && (p["posthog.connection.protocol"] = d);
		const _ = (t, i) => this.ss(t, i, Lu, p);
		_("posthog.flags.request.queue_duration", u - s - v - f), _("posthog.flags.request.dns_duration", v), _("posthog.flags.request.connect_duration", f), h && _("posthog.flags.request.tls_duration", a - h), _("posthog.flags.request.response_wait_duration", c - u), _("posthog.flags.request.download_duration", i - c);
	}
	ss(t, i, e, s) {
		var n;
		null == (n = this.instance.metrics) || n.histogram(t, i, {
			unit: "ms",
			attributes: Ci({}, s),
			bounds: e
		});
	}
};
var Hu = {};
var qu = 0;
var Wu = () => {};
var Vu = (t) => m(["distinct_id", "distinctid"], t.toLowerCase()) || m(["undefined", "null"], t.toLowerCase());
var Gu = "Consent opt in/out is not valid with cookieless_mode=\"always\" and will be ignored";
var Ku = "Surveys module not available";
var Ju = [
	"$user_id",
	Wn,
	fs,
	ir,
	An
];
var Yu = "sanitize_properties is deprecated. Use before_send instead";
var Qu = "Invalid value for property_denylist config: ";
var Xu = [
	"$recording_status",
	"$sdk_debug_recording_script_not_loaded",
	"$sdk_debug_replay_url_trigger_status",
	"$sdk_debug_replay_event_trigger_status",
	"$sdk_debug_replay_linked_flag_trigger_status",
	"$sdk_debug_replay_rrweb_error",
	"$sdk_debug_replay_internal_buffer_length",
	"$sdk_debug_replay_flushed_size"
];
var Zu = [
	"$feature_flag_called",
	"$$heatmap",
	"$snapshot"
];
var tc = /^[\w.-]{1,64}$/;
var ic = (t) => "$" === t.charAt(0) && !m(Zu, t);
var ec = /^[A-Za-z0-9_-]{1,400}$/;
var sc = [{
	property: "$fbc",
	cookieName: "_fbc",
	pattern: /^fb\.[0-9]+\.[0-9]+\.[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)?$/,
	isClick: !0
}, {
	property: "$fbp",
	cookieName: "_fbp",
	pattern: /^fb\.[0-9]+\.[0-9]+\.[0-9]+$/,
	isClick: !1
}];
var nc = (t, i) => {
	const e = t.get_property(i.isClick ? Mn : jn);
	return R(e) && i.pattern.test(e) ? {
		value: e,
		delivered: !1
	} : P(e) && R(e.value) && i.pattern.test(e.value) ? {
		value: e.value,
		delivered: !0 === e.delivered
	} : void 0;
};
var rc = (t, i, e, s) => {
	t.register({ [i.isClick ? Mn : jn]: {
		value: e,
		delivered: s
	} });
};
var oc = (t, i, e, s) => e === (null == s ? void 0 : s.value) ? {
	value: e,
	pending: !s.delivered
} : (rc(t, i, e, !1), {
	value: e,
	pending: !0
});
var lc = [
	"token",
	"distinct_id",
	sr
];
var ac = "posthog";
var hc = [...lu].sort()[lu.length - 1];
var uc = (t) => {
	const i = {};
	return t && "unset" !== t ? ("2025-11-30" > t || (i.strictMinimumDuration = !0), "2026-05-30" > t || (i.canvasCapture = { resolutionScale: .6 }), "2026-06-25" > t || (i.streamNetworkBody = !0), "2026-08-30" > t || (i.captureJsonLd = !0), i) : i;
};
var cc = (i) => {
	var e;
	return Ci({
		api_host: "https://us.i.posthog.com",
		flags_api_host: null,
		ui_host: null,
		asset_host: null,
		token: "",
		autocapture: !0,
		cross_subdomain_cookie: Er(null == s ? void 0 : s.location),
		persistence: "localStorage+cookie",
		persistence_name: "",
		cookie_persisted_properties: [],
		loaded: Wu,
		save_campaign_params: !0,
		custom_campaign_params: [],
		custom_blocked_useragents: [],
		save_referrer: !0,
		capture_pageleave: "if_capture_pageview",
		defaults: null != i ? i : "unset",
		__preview_deferred_init_extensions: !1,
		__preview_replay_sync_fetch: !0,
		__preview_external_dependency_versioned_paths: !1,
		__preview_cookie_wins_on_conflict: !1,
		debug: n && R(null == n ? void 0 : n.search) && -1 !== n.search.indexOf("__posthog_debug=true") || !1,
		cookie_expiration: 365,
		upgrade: !1,
		disable_session_recording: !1,
		disable_persistence: !1,
		disable_web_experiments: !0,
		disable_surveys: !1,
		disable_surveys_automatic_display: !1,
		disable_conversations: !1,
		disable_product_tours: !1,
		disableDeviceModel: !1,
		reuseAnonymousId: !1,
		disable_external_dependency_loading: !1,
		strict_script_versioning: "fallback",
		enable_recording_console_log: void 0,
		secure_cookie: "https:" === (null == t || null == (e = t.location) ? void 0 : e.protocol),
		ip: !1,
		opt_out_capturing_by_default: !1,
		opt_out_persistence_by_default: !1,
		opt_out_useragent_filter: !1,
		opt_out_capturing_persistence_type: "localStorage",
		consent_persistence_name: null,
		opt_out_capturing_cookie_prefix: null,
		opt_in_site_apps: !1,
		property_denylist: [],
		respect_dnt: !1,
		sanitize_properties: null,
		request_headers: {},
		request_batching: !0,
		properties_string_max_length: 65535,
		mask_all_element_attributes: !1,
		mask_all_text: !1,
		mask_personal_data_properties: !1,
		custom_personal_data_properties: [],
		advanced_disable_flags: !1,
		advanced_disable_decide: !1,
		advanced_disable_feature_flags: !1,
		advanced_disable_feature_flags_on_first_load: !1,
		advanced_only_evaluate_survey_feature_flags: !1,
		advanced_feature_flags_dedup_per_session: !1,
		advanced_enable_surveys: !1,
		advanced_disable_toolbar_metrics: !1,
		feature_flag_request_timeout_ms: 3e3,
		feature_flag_request_max_retries: 1,
		surveys_request_timeout_ms: 1e4,
		on_request_error(t) {
			0 !== t.statusCode && ts.error("Bad HTTP status: " + t.statusCode + " " + t.text);
		},
		get_device_id: (t) => t,
		capture_performance: void 0,
		name: "posthog",
		bootstrap: {},
		disable_compression: !1,
		session_idle_timeout_seconds: 1800,
		person_profiles: ur,
		before_send: void 0,
		get_current_url: void 0,
		request_queue_config: { flush_interval_ms: 3e3 },
		error_tracking: {},
		_onCapture: Wu
	}, ((t) => ({
		rageclick: t && t >= "2026-05-30" ? {
			content_ignorelist: To,
			ignore_text_selection: !0
		} : !t || "2025-11-30" > t || { content_ignorelist: !0 },
		capture_pageview: !t || "2025-05-24" > t || "history_change",
		session_recording: uc(t),
		external_scripts_inject_target: t && t >= "2026-01-30" ? "head" : "body",
		internal_or_test_user_hostname: t && t >= "2026-01-30" ? /^(localhost|127\.0\.0\.1)$/ : void 0,
		persistence_save_debounce_ms: t && t >= "2026-05-30" ? 250 : 0,
		split_storage: !(!t || "2026-05-30" > t),
		detect_google_search_app: !(!t || "2026-05-30" > t),
		disable_capture_url_hashes: !(!t || "2026-06-25" > t),
		cookieWinsOnConflict: !(!t || "unset" === t || "2026-08-29" > t)
	}))(i));
};
var dc = [
	["process_person", "person_profiles"],
	["xhr_headers", "request_headers"],
	["cookie_name", "persistence_name"],
	["disable_cookie", "disable_persistence"],
	["__preview_disable_beacon", "disable_beacon"],
	["store_google", "save_campaign_params"],
	["verbose", "debug"],
	["__preview_cookie_wins_on_conflict", "cookieWinsOnConflict"],
	["__extensionClasses", "extensionClasses"]
];
var vc = (t) => {
	var i;
	return null !== (i = t.extensionClasses) && void 0 !== i ? i : t.__extensionClasses;
};
var fc = (t) => Ci(Ci({}, gc.__defaultExtensionClasses), vc(t));
var pc = (t) => {
	const i = {};
	for (const [e, s] of dc) O(t[e]) || (i[s] = t[e]);
	const e = mr({}, i, t), s = t.__preview_external_dependency_versioned_paths;
	return O(s) || (O(t.strict_script_versioning) && (e.strict_script_versioning = !!s), R(s) && O(t.asset_host) && (e.asset_host = s)), x(t.property_blacklist) && (O(t.property_denylist) ? e.property_denylist = t.property_blacklist : x(t.property_denylist) ? e.property_denylist = [...t.property_blacklist, ...t.property_denylist] : ts.error(Qu + t.property_denylist)), e;
};
var _c = class {
	constructor() {
		this.__forceAllowLocalhost = !1;
	}
	get lf() {
		return this.__forceAllowLocalhost;
	}
	set lf(t) {
		ts.error("WebPerformanceObserver is deprecated and has no impact on network capture. Use `_forceAllowLocalhostNetworkCapture` on `posthog.sessionRecording`"), this.__forceAllowLocalhost = t;
	}
};
var gc = class i {
	af(t) {
		if (!t) return;
		const i = this.uf.indexOf(t);
		-1 !== i && this.uf.splice(i, 1);
	}
	cf(t, i) {
		var e;
		return this.af(t), this.uf.push(i), null == (e = i.initialize) || e.call(i), i;
	}
	hf() {
		return no(this.config, this.consent);
	}
	df() {
		if (this.ff) return;
		if (!this.vf || !("capture_pageview" in this.vf)) return;
		if (fc(this.config).historyAutocapture) return;
		const t = this.config.capture_pageview;
		("history_change" === t || P(t) && (t.path || t.search || t.hash && !this.config.disable_capture_url_hashes)) && (this.ff = !0, ts.warn("capture_pageview is set to capture history changes, but the history autocapture extension is not loaded, so only the first pageview of each page load is captured. With the slim bundle, pass extensionClasses: { historyAutocapture: AnalyticsExtensions.historyAutocapture } from 'posthog-js/dist/extension-bundles', or set capture_pageview: true to capture page loads only."));
	}
	pf(t = {}) {
		var e;
		!this.gf && this.vf && (this.gf = !0, null == (e = i.__warnIfExtensionsMissing) || e.call(i, this.vf, t));
	}
	mf() {
		if (this.yf) return;
		if (this.config.reuseAnonymousId) return;
		if (this.config.segment) return;
		if (this.hf()) return;
		const t = "memory" === this.config.persistence || "sessionStorage" === this.config.persistence;
		if (!t && !this.config.disable_persistence) return;
		if (this.bf) return;
		let i, e, s;
		t ? (i = `persistence is set to '${this.config.persistence}'`, e = "memory" === this.config.persistence ? "on every page load" : "for every new browser tab or window", s = "Either set persistence to 'localStorage+cookie', keep this persistence and pass a stable ID through bootstrap.distinctID, or enable reuseAnonymousId.") : (i = "persistence is disabled (disable_persistence is true)", e = "on every page load", s = "Either set disable_persistence to false, keep persistence disabled and pass a stable ID through bootstrap.distinctID, or enable reuseAnonymousId."), this.yf = !0, console.warn("[PostHog.js]", `${i} but no bootstrap.distinctID was provided. PostHog will mint a new distinct ID ${e}, so calling identify() merges a new ID onto the person each time. A person can then pass the distinct-ID limit and its events stop appearing on person pages and the session tab. ${s}`);
	}
	_f() {
		const t = this.persistence;
		if (!t || this.wf) return;
		if (this.hf()) return void ("on_reject" === this.config.cookieless_mode && "$posthog_cookieless" !== this.get_distinct_id() && (this.kf(), this.Sf()));
		if ("$posthog_cookieless" !== this.get_distinct_id()) return;
		this.xf() || t.load(!0);
		const i = this.get_distinct_id();
		if (!i || "$posthog_cookieless" === i) {
			const i = this.config.get_device_id(Ar());
			this.register({
				distinct_id: i,
				$device_id: i
			}), t.set_property(Jn, ar);
		}
		this.kf();
	}
	get decideEndpointWasHit() {
		var t, i;
		return null !== (t = null == (i = this.featureFlags) ? void 0 : i.hasLoadedFlags) && void 0 !== t && t;
	}
	get flagsEndpointWasHit() {
		var t, i;
		return null !== (t = null == (i = this.featureFlags) ? void 0 : i.hasLoadedFlags) && void 0 !== t && t;
	}
	constructor() {
		var t;
		this.$f = !1, this.Cf = !1, this.Tf = !1, this.webPerformance = new _c(), this.Mf = !1, this.version = Ms.LIB_VERSION, this.__loadExternalDependency = ns, this.If = /* @__PURE__ */ new Set(), this.Ef = !1, this.Af = "", this.ts = new Yh(), this.uf = [], this.Rf = [], this.Of = !1, this.Pf = 0, this.bf = !1, this.yf = !1, this.ff = !1, this.gf = !1, this.wf = !1, this._calculate_event_properties = this.calculateEventProperties.bind(this), this.config = cc(), this.SentryIntegration = Ml, this.sentryIntegration = (t) => function(t, i) {
			const e = Al(t, i);
			return {
				name: Fl,
				processEvent: (t) => e(t)
			};
		}(this, t), this.__request_queue = [], this.__loaded = !1, this.analyticsDefaultEndpoint = "/e/", this.Ff = !1, this.Df = null, this.Lf = null, this.Nf = null, this.scrollManager = new nu(this), this.pageViewManager = new jl(this), this.rateLimiter = new Ha(this), this.requestRouter = new pu(this), this.consent = new ro(this), this.externalIntegrations = new $u(this);
		const e = null !== (t = i.__defaultExtensionClasses) && void 0 !== t ? t : {};
		this.featureFlags = e.featureFlags && new e.featureFlags(this), this.toolbar = e.toolbar && new e.toolbar(this), this.surveys = e.surveys && new e.surveys(this), this.conversations = e.conversations && new e.conversations(this), this.logs = e.logs && new e.logs(this), this.metrics = e.metrics && new e.metrics(this), this.experiments = e.experiments && new e.experiments(this), this.exceptions = e.exceptions && new e.exceptions(this), this.people = {
			set: (t, i, e) => {
				const s = R(t) ? { [t]: i } : t;
				this.setPersonProperties(s), e?.({});
			},
			set_once: (t, i, e) => {
				const s = R(t) ? { [t]: i } : t;
				this.setPersonProperties(void 0, s), e?.({});
			}
		}, this.on("eventCaptured", (t) => ts.info(`send "${null == t ? void 0 : t.event}"`, t));
	}
	init(t, e, s) {
		if (s && s !== ac) {
			var n;
			const r = null !== (n = Hu[s]) && void 0 !== n ? n : new i();
			return r._init(t, e, s), Hu[s] = r, Hu[ac][s] = r, r;
		}
		return this._init(t, e, s);
	}
	_init(i, e = {}, n) {
		var r, o, l;
		const a = R(i) ? i.trim() : "";
		if (!a) return ts.critical("PostHog was initialized without a token. This likely indicates a misconfiguration. Please check the first argument passed to posthog.init()"), this;
		var h;
		if (this.__loaded) return a !== (null == (h = this.config) ? void 0 : h.token) ? console.warn("[PostHog.js]", `You have already initialized PostHog with a different project token! Re-initializing is a no-op, so events will keep going to the project this instance was initialized with. To capture into a second project, load PostHog once, then initialize a named instance after the SDK has loaded, e.g. posthog.init('${a}', { ... }, 'project2')`) : console.warn("[PostHog.js]", "You have already initialized PostHog! Re-initializing is a no-op"), this;
		this.__loaded = !0, this.config = cc(e.defaults), e.debug = this.jf(e.debug), this.vf = e, this.qf = [], e.person_profiles ? this.Lf = e.person_profiles : e.process_person && (this.Lf = e.process_person);
		const u = cc(e.defaults), c = pc(e), d = mr({}, u, c, {
			name: n,
			token: a
		});
		P(u.rageclick) && P(c.rageclick) && (d.rageclick = mr({}, u.rageclick, c.rageclick)), P(u.session_recording) && P(c.session_recording) && (d.session_recording = mr({}, u.session_recording, c.session_recording)), this.set_config(d), this.config.on_xhr_error && ts.error("on_xhr_error is deprecated. Use on_request_error instead"), this.compression = e.disable_compression ? void 0 : p.GZipJS;
		const v = this.xf(), f = !this.hf();
		if (this.persistence = new Pa(this.config, v, !0, f), this.sessionPersistence = "sessionStorage" === this.config.persistence || "memory" === this.config.persistence ? this.persistence : new Pa(Ci(Ci({}, this.config), {}, { persistence: "sessionStorage" }), v, !1, f), this.Af = "ph_" + (this.config.persistence_name || this.config.token) + "_session_registered_properties", "memory" !== this.config.persistence && !v && eo.Ce()) {
			const t = eo.$e(this.Af);
			x(t) && t.forEach((t) => {
				R(t) && this.If.add(t);
			});
		} else eo.Ae(this.Af);
		const _ = Ci({}, this.persistence.props), g = Ci({}, this.sessionPersistence.props);
		this.register({ $initialization_time: (/* @__PURE__ */ new Date()).toISOString() }), this.Bf = new Kh((t, i) => this.zf(t, i), this.config.request_queue_config), this.Hf = new su(this), this.__request_queue = [];
		const m = this.hf();
		m || (this.sessionManager = new tu(this), this.sessionPropsManager = new ou(this, this.sessionManager, this.persistence), this.sessionManager.onSessionId((t, i, e) => {
			(null != e && e.activityTimeout || null != e && e.sessionPastMaximumLength || null != e && e.crossTabAdoption) && this.Uf();
		})), O(this.get_distinct_id()) || this.Wf() || (this.persistence.syncCookieProperties(), this.Wf() || (this.persistence.unregister(zr), this.persistence.unregister(Ju))), this.Vf(), this.config.__preview_deferred_init_extensions ? (ts.info("Deferring extension initialization to improve startup performance"), this.Gf = setTimeout(() => {
			this.Gf = void 0, this.Qf(m);
		}, 0)) : (ts.info("Initializing extensions synchronously"), this.Qf(m)), Ms.DEBUG = Ms.DEBUG || this.config.debug, Ms.DEBUG && ts.info("Starting in debug mode", {
			this: this,
			config: e,
			thisC: Ci({}, this.config),
			p: _,
			s: g
		}), this.config.identity_distinct_id && !(null == (r = e.bootstrap) ? void 0 : r.distinctID) && (e.bootstrap = Ci(Ci({}, e.bootstrap), {}, {
			distinctID: this.config.identity_distinct_id,
			isIdentifiedID: !0
		}));
		const y = null == (o = e.bootstrap) ? void 0 : o.distinctID;
		if (this.bf = !!y && !I(y), null == (l = e.bootstrap) ? void 0 : l.distinctID) {
			const t = e.bootstrap.distinctID, i = !O(this.get_distinct_id()) && !this.Wf(), s = i ? void 0 : this.get_distinct_id(), n = this.persistence.get_property(Jn);
			if (e.bootstrap.isIdentifiedID && null != s && s !== t && "anonymous" === n) this.identify(t);
			else if (e.bootstrap.isIdentifiedID && null != s && s !== t && "identified" === n) ts.warn("Bootstrap distinctID differs from an already-identified user. The existing identity is preserved. Call reset() before reinitializing if you intend to switch users.");
			else {
				const s = this.config.get_device_id(Ar()), n = i ? this.Jf() : void 0, r = e.bootstrap.isIdentifiedID ? null != n ? n : s : t;
				this.persistence.set_property(Jn, e.bootstrap.isIdentifiedID ? hr : ar), this.register({
					distinct_id: t,
					$device_id: r
				});
			}
		}
		if (m) this.register_once({
			distinct_id: er,
			$device_id: null
		}, "");
		else if (!this.Wf()) {
			const t = this.get_distinct_id();
			O(t) || I(t) || ts.warn(`Replacing invalid persisted distinct_id of type ${typeof t} with a new anonymous ID`);
			const i = this.config.get_device_id(Ar());
			var b;
			this.persistence.syncCookieProperties(), this.Wf() || this.register({
				distinct_id: i,
				$device_id: null !== (b = this.Jf()) && void 0 !== b ? b : i,
				[Jn]: ar
			});
		}
		const w = fc(this.config);
		var S, E, k;
		return w.exceptions && (this.exceptions = null !== (S = this.exceptions) && void 0 !== S ? S : new w.exceptions(this), null == (E = (k = this.exceptions).Zf) || E.call(k), this.uf.push(this.exceptions)), w.exceptionObserver && this.uf.push(this.exceptionObserver = new w.exceptionObserver(this)), kr(t, "onpagehide" in self ? "pagehide" : "unload", this._handle_unload.bind(this), { passive: !1 }), kr(t, "pageshow", (t) => {
			if (this.Cf = !1, !this.Tf) {
				var i;
				if (t.persisted && this.persistence) {
					const t = this.persistence.get_property(Rn), i = this.persistence.get_property(Jn);
					this.persistence.load(), this.Kf() || t === this.persistence.get_property("distinct_id") && i === this.persistence.get_property("$user_state") || this.Yf();
				}
				null == (i = this.Hf) || i.resume();
			}
		}), null != s && s.addEventListener && kr(s, ws, this.Xf.bind(this)), e.segment ? Il(this, () => this.tv()) : this.tv(), T(this.config._onCapture) && this.config._onCapture !== Wu && (ts.warn("onCapture is deprecated. Please use `before_send` instead"), this.on("eventCaptured", (t) => this.config._onCapture(t.event, t))), this.config.ip && ts.warn("The `ip` config option has NO EFFECT AT ALL and has been deprecated. Use a custom transformation or \"Discard IP data\" project setting instead. See https://posthog.com/tutorials/web-redact-properties#hiding-customer-ip-address for more information."), O(e.__extensionClasses) || ts.warn("`__extensionClasses` is deprecated. Use `extensionClasses` instead."), this.config.disableDeviceModel || function() {
			return hu.apply(this, arguments);
		}().then((t) => {
			t && this.register({ [Fn]: t });
		}).catch(Wu), this;
	}
	ev(t) {
		const i = t;
		return R(i.name) && T(i.setup);
	}
	iv(t, i) {
		var e = this;
		this.ev(t) ? i.push(J(function* () {
			try {
				yield t.setup(e.nv());
			} catch (e) {
				ts.error(`Failed to set up extension "${t.name}"`, e);
				try {
					var i;
					yield null == (i = t.dispose) ? void 0 : i.call(t);
				} catch (i) {
					ts.error(`Failed to dispose extension "${t.name}"`, i);
				}
			}
		})) : this.uf.push(t);
	}
	Vf() {
		var t, e, s, n = this;
		const r = null !== (t = null == (e = vc(this.config)) ? void 0 : e.featureFlags) && void 0 !== t ? t : null == (s = i.__defaultExtensionClasses) ? void 0 : s.featureFlags;
		var o, l, a;
		if (r) if (this.featureFlags && this.featureFlags instanceof r || (null == (o = this.sv) || o.call(this), this.sv = void 0, this.featureFlags = new r(this)), T(this.featureFlags.onReloading) && T(this.featureFlags.setup)) {
			if (!this.sv) {
				this.sv = this.featureFlags.onReloading(() => {
					this.ts.emit("featureFlagsReloading", !0);
				});
				const t = this.featureFlags;
				J(function* () {
					try {
						yield t.setup(n.nv());
					} catch (i) {
						ts.error("Failed to set up feature flags", i);
						const e = n.sv;
						n.sv = void 0;
						try {
							e?.();
						} catch (t) {
							ts.error("Failed to unsubscribe feature flag reloading", t);
						}
						try {
							yield t.dispose();
						} catch (t) {
							ts.error("Failed to dispose feature flags", t);
						}
					}
				})();
			}
		} else null == (l = (a = this.featureFlags).initialize) || l.call(a);
	}
	Qf(t) {
		const i = performance.now(), e = fc(this.config), s = [];
		var n, r, o, l, a, h, u;
		e.historyAutocapture && this.uf.push(this.historyAutocapture = new e.historyAutocapture(this)), this.df(), this.pf(e), e.tracingHeaders && this.uf.push(this.tracingHeaders = new e.tracingHeaders(this)), e.siteApps && this.uf.push(this.siteApps = new e.siteApps(this)), e.sessionRecording && !t && this.uf.push(this.sessionRecording = new e.sessionRecording(this)), e.autocapture && this.iv(this.autocapture = new e.autocapture(this), s), e.surveys && this.iv(this.surveys = null !== (n = this.surveys) && void 0 !== n ? n : new e.surveys(this), s), e.logs && this.iv(this.logs = null !== (r = this.logs) && void 0 !== r ? r : new e.logs(this), s), e.metrics && this.uf.push(this.metrics = null !== (o = this.metrics) && void 0 !== o ? o : new e.metrics(this)), e.conversations && this.uf.push(this.conversations = null !== (l = this.conversations) && void 0 !== l ? l : new e.conversations(this)), e.productTours && this.uf.push(this.productTours = new e.productTours(this)), e.heatmaps && this.uf.push(this.heatmaps = new e.heatmaps(this)), e.webVitalsAutocapture && this.iv(this.webVitalsAutocapture = new e.webVitalsAutocapture(this), s), e.deadClicksAutocapture && this.uf.push(this.deadClicksAutocapture = new e.deadClicksAutocapture(this, Cl)), e.toolbar && this.uf.push(this.toolbar = null !== (a = this.toolbar) && void 0 !== a ? a : new e.toolbar(this)), e.experiments && this.uf.push(this.experiments = null !== (h = this.experiments) && void 0 !== h ? h : new e.experiments(this)), e.webMCP && this.uf.push(this.webMCP = null !== (u = this.webMCP) && void 0 !== u ? u : new e.webMCP(this));
		const c = this.uf.length > 0 || s.length > 0;
		this.config.disable_scroll_properties || s.unshift(() => {
			this.scrollManager.startMeasuringScrollPosition();
		}), this.uf.forEach((t) => {
			t.initialize && s.push(() => {
				var i;
				null == (i = t.initialize) || i.call(t);
			});
		}), s.push(() => {
			if (this.rv) {
				const t = this.rv;
				this.rv = void 0, this.uf.forEach((i) => {
					var e;
					return null == (e = i.onRemoteConfig) ? void 0 : e.call(i, t);
				});
			}
		}), this.ov(s, i, c);
	}
	ov(t, i, e) {
		for (var s, n; t.length > 0;) {
			if (this.config.__preview_deferred_init_extensions && performance.now() - i >= 30 && t.length > 0) return void (this.Gf = setTimeout(() => {
				this.Gf = void 0, this.ov(t, i, e);
			}, 0));
			const s = t.shift();
			if (s) try {
				s();
			} catch (t) {
				ts.error("Error initializing extension:", t);
			}
		}
		const r = Math.round(performance.now() - i);
		e && r > 0 ? this.register_for_session({
			[nr]: this.config.__preview_deferred_init_extensions ? "deferred" : "synchronous",
			[rr]: r
		}) : O(null == (s = this.sessionPersistence) ? void 0 : s.props.$sdk_debug_extensions_init_method) && O(null == (n = this.sessionPersistence) ? void 0 : n.props.$sdk_debug_extensions_init_time_ms) || (this.unregister_for_session(nr), this.unregister_for_session(rr)), this.config.__preview_deferred_init_extensions && ts.info(`PostHog extensions initialized (${r}ms)`);
	}
	Dh(t) {
		if (!s || !s.body) return ts.info("document not ready yet, trying again in 500 milliseconds..."), void setTimeout(() => {
			this.Dh(t);
		}, 500);
		if (this.config.__preview_deferred_init_extensions && (this.rv = t), this.es = t, this.compression = void 0, t.ok) {
			var i;
			const e = t.config;
			e.supportedCompression && !this.config.disable_compression && (this.compression = m(e.supportedCompression, p.GZipJS) ? p.GZipJS : m(e.supportedCompression, p.Base64) ? p.Base64 : void 0), null != (i = e.analytics) && i.endpoint && (this.analyticsDefaultEndpoint = e.analytics.endpoint);
		}
		this.set_config({ person_profiles: this.Lf ? this.Lf : ur }), this.ts.emit("extensionsRemoteConfig", t), this.uf.forEach((i) => {
			var e;
			return null == (e = i.onRemoteConfig) ? void 0 : e.call(i, t);
		});
	}
	tv() {
		try {
			this.config.loaded(this);
		} catch (t) {
			ts.critical("`loaded` function failed", t);
		}
		if (this.lv(), this.config.internal_or_test_user_hostname && (null == n ? void 0 : n.hostname)) {
			const t = n.hostname, i = this.config.internal_or_test_user_hostname;
			("string" == typeof i ? t === i : i.test(t)) && this.setInternalOrTestUser();
		}
		this.config.capture_pageview && setTimeout(() => {
			(this.consent.isOptedIn() || this.hf()) && this.av();
		}, 1), this.uv = new Wa(this), this.uv.load();
	}
	lv() {
		var t;
		this.is_capturing() && this.config.request_batching && (null == (t = this.Bf) || t.enable());
	}
	_dom_loaded() {
		this.is_capturing() && _r(this.__request_queue, (t) => this.zf(t)), this.__request_queue = [], this.lv();
	}
	_handle_unload() {
		var t, i, e, s, n, r;
		this.Cf = !0, null == (t = this.surveys) || null == (i = t.handlePageUnload) || i.call(t), null == (e = this.metrics) || e.flush("sendBeacon"), this.config.request_batching ? (this.hv() && this.capture(vr), null == (s = this.logs) || s.flushLogs("sendBeacon"), null == (n = this.Bf) || n.unload(), null == (r = this.Hf) || r.unload()) : this.hv() && this.capture(vr, null, { transport: "sendBeacon" });
	}
	Xf() {
		var t;
		"hidden" === (null == s ? void 0 : s.visibilityState) && (null == (t = this.Bf) || t.flush());
	}
	_send_request(t) {
		Gh(this, t);
	}
	zf(t, i) {
		this.Hf ? this.Hf.retriableRequest(t, i) : this._send_request(i ? Ci(Ci({}, t), {}, { transport: i }) : t);
	}
	_execute_array(t) {
		qu++;
		try {
			let i;
			const e = [], s = [], n = [];
			_r(t, (t) => {
				if (t) if (i = t[0], x(i)) n.push(t);
				else if (T(t)) try {
					t.call(this);
				} catch (i) {
					ts.error("Error executing queued PostHog call", t, i);
				}
				else x(t) && "alias" === i ? e.push(t) : x(t) && -1 !== i.indexOf("capture") && T(this[i]) ? n.push(t) : s.push(t);
			});
			const r = function(t, i) {
				_r(t, function(t) {
					try {
						if (x(t[0])) {
							let e = i;
							gr(t, function(t) {
								e = e[t[0]].apply(e, t.slice(1));
							});
						} else i[t[0]].apply(i, t.slice(1));
					} catch (i) {
						ts.error("Error executing queued PostHog call", t, i);
					}
				});
			};
			r(e, this), r(s, this), r(n, this);
		} finally {
			qu--;
		}
	}
	push(t) {
		if (qu > 0 && x(t) && R(t[0])) {
			const e = i.prototype[t[0]];
			T(e) && e.apply(this, t.slice(1));
			return;
		}
		this._execute_array([t]);
	}
	capture(t, i, e) {
		return this.Ju(t, i, e);
	}
	Ju(t, i, e, s) {
		var n, r, o, l, a, h;
		if (!(this.__loaded && this.persistence && this.sessionPersistence && this.Bf)) return void ts.uninitializedWarning("posthog.capture");
		if (!this.is_capturing()) return void ts.info(`Event "${t}" was not captured because capturing is disabled (opted out or consent pending).`);
		if (O(t) || !R(t)) return void ts.error("No event name provided to posthog.capture");
		if (this._f(), "$snapshot" === t && this.hf()) return;
		const u = !this.config.opt_out_useragent_filter && this._is_bot();
		if (u && !this.config.__preview_capture_bot_pageviews) return this.$f || (this.$f = !0, console.warn("[PostHog.js] Events are being dropped because the user agent looks like a bot. Set `opt_out_useragent_filter: true` to capture them, e.g. in end-to-end tests. Note that logs from `captureLog` are not subject to this filter.")), void ts.info(`Event "${t}" was not captured because the user agent looks like a bot. Set \`opt_out_useragent_filter: true\` to capture it.`);
		const c = (null == e ? void 0 : e.skip_client_rate_limiting) ? void 0 : this.rateLimiter.clientRateLimitContext();
		if (null == c ? void 0 : c.isRateLimited) return void ts.critical("This capture call is ignored due to client rate limiting.");
		null != i && i.$current_url && !R(null == i ? void 0 : i.$current_url) && (ts.error("Invalid `$current_url` property provided to `posthog.capture`. Input must be a string. Ignoring provided value."), null == i || delete i.$current_url), "$exception" !== t || null != e && e.dv || ts.warn("Using `posthog.capture('$exception')` is unreliable because it does not attach required metadata. Use `posthog.captureException(error)` instead, which attaches required metadata automatically."), this.persistence.syncCookieProperties();
		const d = this.Kf();
		if (s && d && "anonymous" === this.persistence.get_property("$user_state")) return;
		let v;
		this.sessionPersistence.update_search_keyword(), this.config.save_campaign_params && (v = this.sessionPersistence.update_campaign_params()), this.config.save_referrer && this.sessionPersistence.update_referrer_info(), (this.config.save_campaign_params || this.config.save_referrer) && this.persistence.set_initial_person_info();
		const f = /* @__PURE__ */ new Date(), p = (null == e ? void 0 : e.timestamp) || f, _ = yi(null == e ? void 0 : e.uuid, Ar);
		s && !0 === s.$process_person_profile && this.fv() && this.vv("_calculate_event_properties");
		let g = {
			uuid: _,
			event: t,
			properties: null != s ? s : this.pv(t, i || {}, p, _, !1, !0)
		};
		const m = null == (n = this.featureFlags) || null == (r = n.flagEventCapture) ? void 0 : r.call(n, i);
		var y;
		if (m && (gr(m.omit, (t) => {
			delete g.properties[t];
		}), !1 === (null == (y = m.resolved) ? void 0 : y.call(m, g.properties)))) return;
		"$pageview" === t && this.config.__preview_capture_bot_pageviews && u && (g.event = "$bot_pageview", g.properties.$browser_type = "bot"), c && (g.properties.$lib_rate_limit_remaining_tokens = c.remainingTokens);
		const b = "$feature_flag_called" === t && !1 === g.properties.$feature_flag_has_experiment && !0 === this.get_property("$minimal_flag_called_events");
		null != e && e.$set && !b && (g.$set = null == e ? void 0 : e.$set);
		const w = P(null == i ? void 0 : i.$set) ? i.$set : void 0, S = x(null == i ? void 0 : i.$unset) ? i.$unset : [], E = (null == e ? void 0 : e.$unset) || [], k = !(!this.config.save_campaign_params || this.hf()), T = this.persistence;
		T.refreshMetaIdentifiersBeforeCapture();
		const I = sc.map((t) => {
			var i;
			const s = t.property, n = !!(null == e ? void 0 : e.$set) && s in e.$set, r = n || !!w && s in w, o = ((t, i, e, s, n, r, o) => {
				const l = nc(t, i);
				if (n || s && (!R(e) || !i.pattern.test(e))) return void t.unregister(i.isClick ? Mn : jn);
				if (s) return oc(t, i, e, l);
				const a = i.isClick && R(o) && ec.test(o) ? o : void 0, h = r ? Tr(i.cookieName) : void 0, u = R(h) && i.pattern.test(h) ? h : void 0;
				return !u || i.isClick && !((t, i, e) => {
					const s = t.split(".");
					if (i) return s[3] === i;
					if (!e) return !0;
					const n = e.value.split(".");
					return s[3] === n[3] || Number(s[2]) > Number(n[2]);
				})(u, a, l) ? a ? (null == l ? void 0 : l.value.split(".")[3]) === a ? {
					value: l.value,
					pending: !l.delivered
				} : oc(t, i, `fb.1.${Date.now()}.${a}`, l) : l ? {
					value: l.value,
					pending: !l.delivered
				} : void 0 : oc(t, i, u, l);
			})(T, t, n ? null == e || null == (i = e.$set) ? void 0 : i[s] : null == w ? void 0 : w[s], r, -1 !== S.indexOf(s) || -1 !== E.indexOf(s), k, null == v ? void 0 : v.fbclid);
			return o && !0 === g.properties.$process_person_profile && o.pending && !r && !b && (g.$set = Ci({ [s]: o.value }, g.$set)), {
				channel: t,
				update: o
			};
		}), F = null == e ? void 0 : e.$unset;
		F && (g.$unset = F);
		const M = b || s && !1 === g.properties.$process_person_profile ? void 0 : this.gv(null == e ? void 0 : e.$set_once, t !== pr, t === fr);
		if (M && (g.$set_once = M), null != e && e._noTruncate || (j = this.config.properties_string_max_length, g = function(t, i) {
			const e = /* @__PURE__ */ new Set();
			return function t(s, n) {
				if (s !== Object(s)) return i ? i(s) : s;
				if (e.has(s)) return;
				let r;
				if (e.add(s), x(s)) r = [], _r(s, (i) => {
					r.push(t(i));
				});
				else {
					const i = {};
					gr(z(s) ? $r(s) : s, (s, n) => {
						e.has(s) || (i[n] = t(s, n));
					}), r = i;
				}
				return r;
			}(t);
		}(g, (t) => R(t) ? t.slice(0, j) : t)), g.timestamp = p, O(null == e ? void 0 : e.timestamp) || (g.properties.$event_time_override_provided = !0, g.properties.$event_time_override_system_time = f), b && (g.properties = ((t, i = []) => {
			const e = {}, s = (i) => {
				void 0 !== t[i] && (e[i] = t[i]);
			};
			return Ee.forEach(s), !0 !== t.$is_server && ke.forEach(s), i.forEach(s), e;
		})(g.properties, m ? lc.concat(m.keep) : lc)), t === Na.DISMISSED || t === Na.SENT) {
			const e = null == i ? void 0 : i[La.SURVEY_ID], s = null == i ? void 0 : i[La.SURVEY_ITERATION];
			gu({
				id: e,
				current_iteration: s
			}), g.$set = Ci(Ci({}, g.$set), {}, { [js({
				id: e,
				current_iteration: s
			}, t === Na.SENT ? "responded" : "dismissed")]: !0 });
		} else t === Na.SHOWN && (g.$set = Ci(Ci({}, g.$set), {}, { [La.SURVEY_LAST_SEEN_DATE]: (/* @__PURE__ */ new Date()).toISOString() }));
		var j;
		const D = Ci(Ci({}, g.properties.$set), g.$set), N = this.persistence.get_property("$stored_person_properties") || {};
		if (Object.keys(D).some((t) => N[t] !== D[t]) && this.setPersonPropertiesForFlags(D), !A(this.config.before_send)) {
			const t = this.xt(g, null == m ? void 0 : m.failed);
			if (!t) return;
			g = t, g.uuid = yi(g.uuid, Ar);
		}
		if ("$$heatmap" === t && (null == (o = this.heatmaps) ? void 0 : o.filterHeatmapEvent)) {
			const t = this.heatmaps.filterHeatmapEvent(g);
			if (!t) return;
			g = t;
		}
		this.sessionRecording && !this.sessionRecording.isReplayOff && !this.Of && ic(t) && (this.Of = !0, setTimeout(() => this.Of = !1, 3e4));
		const L = [];
		I.forEach(({ channel: t, update: i }) => {
			var e, s, n;
			const r = null !== (e = null == (s = g.$set) ? void 0 : s[t.property]) && void 0 !== e ? e : P(null == (n = g.properties) ? void 0 : n.$set) ? g.properties.$set[t.property] : void 0;
			null != i && i.pending && r === i.value && L.push({
				channel: t,
				value: i.value
			});
		}), this.ts.emit("eventCaptured", g);
		const B = null !== (l = null == e ? void 0 : e._url) && void 0 !== l ? l : this.requestRouter.endpointFor("api", this.analyticsDefaultEndpoint), U = "recordings" === (null == e ? void 0 : e._batchKey) || /\/s\/(?:\?|$)/.test(B), H = Ci(Ci(Ci({
			method: "POST",
			url: B,
			data: g,
			compression: "best-available",
			preferSyncCompression: null == e ? void 0 : e.send_instantly,
			timestampMode: U ? "body" : "capture-body",
			batchKey: null == e ? void 0 : e._batchKey
		}, U && (null == (a = g.properties) ? void 0 : a.$session_id) ? { batchGroup: g.properties.$session_id + (g.properties.$window_id ? `-${g.properties.$window_id}` : "") } : {}), (null == e ? void 0 : e.transport) ? { transport: e.transport } : {}), L.length ? {
			fireCallbackOnDrop: !0,
			callback: (t) => {
				t.statusCode >= 200 && 300 > t.statusCode && ((t, i) => {
					if (!t) return;
					const e = ({ channel: i, value: e }) => {
						const s = nc(t, i);
						return (null == s ? void 0 : s.value) === e && !s.delivered;
					}, s = i.filter(e);
					s.length && (t.refreshMetaIdentifiers(), s.filter(e).forEach(({ channel: i, value: e }) => rc(t, i, e, !0)));
				})(this.persistence, L);
			}
		} : {});
		if (!this.config.request_batching || e && !(null == e ? void 0 : e._batchKey) || (null == e ? void 0 : e.send_instantly)) {
			var q;
			let t;
			!H.transport && !H.callback && C(null !== (q = this.config.request_headers) && void 0 !== q ? q : {}) && this.Cf && (t = "sendBeacon"), this.zf(H, t);
		} else this.Bf.enqueue(H);
		return null == (h = this.featureFlags) || h.sendFlagCallsPendingCapture(), g;
	}
	_addCaptureHook(t) {
		return this.on("eventCaptured", (i) => t(i.event, i));
	}
	getExtension(t) {
		var i;
		return null == (i = this.mv) ? void 0 : i.getExtension(t);
	}
	nv() {
		var t;
		return null !== (t = this.mv) && void 0 !== t ? t : this.mv = new zu(this);
	}
	rs(t) {
		this.Rf.push(t);
		let i = !0;
		return () => {
			if (!i) return;
			i = !1;
			const e = this.Rf.indexOf(t);
			-1 !== e && this.Rf.splice(e, 1);
		};
	}
	Kf(t = !0) {
		var i;
		return !!(null == (i = this.persistence) ? void 0 : i.consumeCookieIdentityChange()) && (this.Yf(t), !0);
	}
	Yf(t = !0) {
		var i, e, s, n;
		this.Nf = null, "anonymous" === (null == (i = this.persistence) ? void 0 : i.get_property("$user_state")) && (null == (s = this.sessionPersistence) || s.clear(), null == (n = this.exceptionObserver) || n.reset(), this.If.clear(), this.yv()), null == (e = this.featureFlags) || e.reset(), t && this.reloadFeatureFlags();
	}
	calculateEventProperties(t, i, e, s, n) {
		return this.pv(t, i, e, s, n, !1);
	}
	pv(i, e, r, o, l, a = !1) {
		if (r = r || /* @__PURE__ */ new Date(), !this.persistence || !this.sessionPersistence) return e;
		this._f(), a || (this.persistence.syncCookieProperties(), this.Kf());
		const u = l ? void 0 : this.persistence.remove_event_timer(i);
		let c = Ci({}, e);
		if (c.token = this.config.token, c.$config_defaults = "latest" === this.config.defaults ? hc : this.config.defaults, this.hf() && (c[sr] = !0), "$snapshot" === i) {
			const t = Ci(Ci({}, this.persistence.properties()), this.sessionPersistence.properties());
			return c.distinct_id = t.distinct_id, (!R(c.distinct_id) && !M(c.distinct_id) || I(c.distinct_id)) && ts.error("Invalid distinct_id for replay event. This indicates a bug in your implementation"), c;
		}
		const d = function(i, e, s, r = !1) {
			var o, l, a, u;
			if (!h) return {};
			const c = i ? [...Gl, ...e || []] : [], [d, f] = li(h), [p, _] = function(t) {
				for (let i = 0; ci.length > i; i++) {
					const [e, s, n] = ci[i], r = t.match(e);
					if (r) {
						const i = n && t.match(n) || r;
						return [s, (null == i ? void 0 : i[1]) || ""];
					}
				}
				return ["", ""];
			}(h), g = function() {
				const t = "u" > typeof navigator ? navigator : void 0;
				return (null == t ? void 0 : t.brave) ? { brave: !0 } : {};
			}(), m = {};
			O(s) || (m.detectGoogleSearchApp = s);
			const y = {}, b = null == (o = navigator) || null == (o = o.userAgentData) ? void 0 : o.platform, w = null == (l = navigator) ? void 0 : l.maxTouchPoints, S = null == t || null == (a = t.screen) ? void 0 : a.width, E = null == t || null == (u = t.screen) ? void 0 : u.height, k = null == t ? void 0 : t.devicePixelRatio;
			O(b) || (y.userAgentDataPlatform = b), O(w) || (y.maxTouchPoints = w), O(S) || (y.screenWidth = S), O(E) || (y.screenHeight = E), O(k) || (y.devicePixelRatio = k);
			const x = mr(wr({
				$os: d,
				$os_version: f,
				$browser: si(h, navigator.vendor, g, m),
				$webview_app: p,
				$webview_app_version: _,
				$device: ai(h),
				$device_type: hi(h, y),
				$timezone: zl(),
				$timezone_offset: fa()
			}), {
				$current_url: Kl(r ? wi(null == n ? void 0 : n.href) : null == n ? void 0 : n.href, c, ql),
				$host: null == n ? void 0 : n.host,
				$pathname: null == n ? void 0 : n.pathname,
				$raw_user_agent: h.length > 1e3 ? h.substring(0, 997) + "..." : h,
				$browser_version: ri(h, navigator.vendor, g, m),
				$browser_language: aa(),
				$browser_language_prefix: ha(),
				$screen_height: null == t ? void 0 : t.screen.height,
				$screen_width: null == t ? void 0 : t.screen.width,
				$viewport_height: null == t ? void 0 : t.innerHeight,
				$viewport_width: null == t ? void 0 : t.innerWidth,
				$lib: v.LIB_NAME,
				$lib_version: v.LIB_VERSION,
				$insert_id: Math.random().toString(36).substring(2, 10) + Math.random().toString(36).substring(2, 10),
				$time: Date.now() / 1e3
			});
			return v.SDK_DIST_CHANNEL && (x.$sdk_dist_channel = v.SDK_DIST_CHANNEL), x;
		}(this.config.mask_personal_data_properties, this.config.custom_personal_data_properties, this.config.detect_google_search_app, this.config.disable_capture_url_hashes);
		if (this.sessionManager) {
			const { sessionId: t, windowId: i } = this.sessionManager.checkAndGetSessionAndWindowId(l, r.getTime(), !0);
			c.$session_id = t, c.$window_id = i;
		}
		let f, p;
		this.sessionPropsManager && mr(c, this.sessionPropsManager.getSessionProps());
		try {
			var _;
			if (this.sessionRecording) {
				const t = this.sessionRecording.sdkDebugProperties, e = !this.Of && ic(i);
				for (const i in t) (e || m(Xu, i)) && (c[i] = t[i]);
			}
			f = null == (_ = this.Hf) ? void 0 : _.length;
		} catch (t) {
			c.$sdk_debug_error_capturing_properties = String(t);
		}
		if (this.requestRouter.region === cu && (c.$lib_custom_api_host = this.config.api_host), p = "$pageview" !== i || l ? "$pageleave" !== i || l ? this.pageViewManager.doEvent() : this.pageViewManager.doPageLeave(r) : this.pageViewManager.doPageView(r, o), c = mr(c, p), "$pageview" === i && s && (c.title = s.title), !O(u)) {
			const t = r.getTime() - u;
			c.$duration = parseFloat((t / 1e3).toFixed(3));
		}
		h && this.config.opt_out_useragent_filter && (c.$browser_type = this._is_bot() ? "bot" : "browser");
		const g = this.persistence.properties(), y = this.sessionPersistence.properties(), b = c.$groups, w = g.$groups;
		P(b) && !C(b) && (c.$groups = Ci(Ci({}, P(w) ? w : {}), b)), gr(["$referrer", "$referring_domain"], (t) => {
			t in g && delete y[t];
		});
		const S = {};
		if (this.Rf.length > 0) for (const t of this.Rf.slice()) try {
			mr(S, t());
		} catch (t) {
			ts.error("Failed to produce browser extension event properties", t);
		}
		c = mr({}, d, g, y, Ci(Ci({}, S), c)), f ? c.$sdk_debug_retry_queue_size = f : delete c.$sdk_debug_retry_queue_size, c.$is_identified = this._isIdentified(), x(this.config.property_denylist) ? gr(this.config.property_denylist, function(t) {
			delete c[t];
		}) : ts.error(Qu + this.config.property_denylist + " or property_blacklist config: " + this.config.property_blacklist);
		const E = this.config.sanitize_properties;
		E && (ts.error(Yu), c = E(c, i));
		const k = this.fv();
		return c.$process_person_profile = k, k && !l && this.vv("_calculate_event_properties"), c;
	}
	gv(t, i = !0, e = !1) {
		var s;
		if (!this.persistence || !this.fv()) return t;
		if (this.Mf && !e) return t;
		let o = mr({}, this.persistence.get_initial_props(), (null == (s = this.sessionPropsManager) ? void 0 : s.getSetOnceProps()) || {}, t || {});
		const l = this.config.sanitize_properties;
		return l && (ts.error(Yu), o = l(o, "$set_once")), i && (this.Mf = !0), C(o) ? void 0 : o;
	}
	register(t, i) {
		var e;
		null == (e = this.persistence) || e.register(t, i);
	}
	register_once(t, i, e) {
		var s;
		null == (s = this.persistence) || s.register_once(t, i, e);
	}
	register_for_session(t) {
		var i, e;
		null == (i = this.persistence) || i.syncCookieProperties(), this.Kf();
		const s = null == (e = this.sessionPersistence) ? void 0 : e.register(t), n = this.If.size;
		Object.keys(t).forEach((t) => this.If.add(t)), (s || this.Ef || this.If.size !== n) && this.yv();
	}
	unregister(t) {
		var i;
		null == (i = this.persistence) || i.unregister(t);
	}
	unregister_for_session(t) {
		var i;
		null == (i = this.sessionPersistence) || i.unregister(t), this.If.delete(t), this.yv();
	}
	bv(t, i) {
		this.register({ [t]: i });
	}
	Uf() {
		this.If.forEach((t) => {
			var i;
			null == (i = this.sessionPersistence) || i.unregister(t);
		}), this.If.clear(), this.yv();
	}
	yv() {
		var t;
		if (this.Ef = !1, !this.Af) return;
		if ("memory" === this.config.persistence || (null == (t = this.sessionPersistence) ? void 0 : t.ao) || !eo.Ce()) return void eo.Ae(this.Af);
		const i = [];
		this.If.forEach((t) => i.push(t)), i.length > 0 ? this.Ef = !eo.Te(this.Af, i) : eo.Ae(this.Af);
	}
	getFeatureFlag(t, i) {
		var e;
		return null == (e = this.featureFlags) ? void 0 : e.getFeatureFlag(t, i);
	}
	getFeatureFlagPayload(t) {
		var i;
		return null == (i = this.featureFlags) ? void 0 : i.getFeatureFlagPayload(t);
	}
	getFeatureFlagResult(t, i) {
		var e;
		return null == (e = this.featureFlags) ? void 0 : e.getFeatureFlagResult(t, i);
	}
	getAllFeatureFlags() {
		var t, i;
		return null !== (t = null == (i = this.featureFlags) ? void 0 : i.getAllFeatureFlags()) && void 0 !== t ? t : [];
	}
	isFeatureEnabled(t, i) {
		var e, s;
		return null !== (e = null == (s = this.featureFlags) ? void 0 : s.isFeatureEnabled(t, i)) && void 0 !== e ? e : null == i ? void 0 : i.defaultValue;
	}
	reloadFeatureFlags() {
		var t;
		null == (t = this.featureFlags) || t.reloadFeatureFlags();
	}
	updateFlags(t, i, e) {
		var s;
		null == (s = this.featureFlags) || s.updateFlags(t, i, e);
	}
	updateEarlyAccessFeatureEnrollment(t, i, e) {
		var s;
		null == (s = this.featureFlags) || s.updateEarlyAccessFeatureEnrollment(t, i, e);
	}
	getEarlyAccessFeatures(t, i = !1, e) {
		var s;
		return null == (s = this.featureFlags) ? void 0 : s.getEarlyAccessFeatures(t, i, e);
	}
	on(t, i) {
		return this.ts.on(t, i);
	}
	onFeatureFlags(t) {
		return this.featureFlags ? this.featureFlags.onFeatureFlags(t) : (t([], {}, { errorsLoading: !0 }), () => {});
	}
	onSurveysLoaded(t) {
		return this.surveys ? this.surveys.onSurveysLoaded(t) : (t([], {
			isLoaded: !1,
			error: Ku
		}), () => {});
	}
	onSessionId(t) {
		var i, e;
		return null !== (i = null == (e = this.sessionManager) ? void 0 : e.onSessionId(t)) && void 0 !== i ? i : () => {};
	}
	getSurveys(t, i = !1) {
		this.surveys ? this.surveys.getSurveys(t, i) : t([], {
			isLoaded: !1,
			error: Ku
		});
	}
	getActiveMatchingSurveys(t, i = !1) {
		this.surveys ? this.surveys.getActiveMatchingSurveys(t, i) : t([], {
			isLoaded: !1,
			error: Ku
		});
	}
	onActiveMatchingSurveysChanged(t) {
		return this.surveys ? this.surveys.onActiveMatchingSurveysChanged(t) : (t([], {
			isLoaded: !1,
			error: Ku
		}), () => {});
	}
	renderSurvey(t, i) {
		var e;
		null == (e = this.surveys) || e.renderSurvey(t, i);
	}
	displaySurvey(t, i = yu) {
		var e;
		null == (e = this.surveys) || e.displaySurvey(t, i);
	}
	cancelPendingSurvey(t) {
		var i;
		null == (i = this.surveys) || i.cancelPendingSurvey(t);
	}
	canRenderSurvey(t) {
		var i, e;
		return null !== (i = null == (e = this.surveys) ? void 0 : e.canRenderSurvey(t)) && void 0 !== i ? i : {
			visible: !1,
			disabledReason: Ku
		};
	}
	canRenderSurveyAsync(t, i = !1) {
		var e, s;
		return null !== (e = null == (s = this.surveys) ? void 0 : s.canRenderSurveyAsync(t, i)) && void 0 !== e ? e : Promise.resolve({
			visible: !1,
			disabledReason: Ku
		});
	}
	Wf() {
		const t = this.get_distinct_id();
		return M(t) ? isFinite(t) : !(!R(t) || I(t)) && ("$posthog_cookieless" === t ? this.hf() : !Vu(t));
	}
	Jf() {
		const t = this.get_property("$device_id");
		return R(t) && !I(t) ? t : void 0;
	}
	_v(t) {
		return !t || I(t) ? (ts.critical("Unique user id has not been set in posthog.identify"), !1) : "$posthog_cookieless" === t ? (ts.critical(`The string "${t}" was set in posthog.identify which indicates an error. This ID is only used as a sentinel value.`), !1) : !Vu(t) || (ts.critical(`The string "${t}" was set in posthog.identify which indicates an error. This ID should be unique to the user and not a hardcoded string.`), !1);
	}
	identify(t, i, e) {
		if (!this.__loaded || !this.persistence) return ts.uninitializedWarning("posthog.identify");
		if (M(t) && (t = t.toString(), ts.warn("The first argument to posthog.identify was a number, but it should be a string. It has been converted to a string.")), !this._v(t)) return;
		if (!this.vv("posthog.identify")) return;
		this._f();
		const s = this.get_distinct_id(), n = this.persistence.syncCookieProperties() && this.get_distinct_id() !== s, r = this.Kf(!1), o = this.persistence.rh();
		let l = !1;
		try {
			const s = this.get_distinct_id();
			this.register({ $user_id: t }), this.get_property("$device_id") || this.register_once({
				$had_persisted_distinct_id: !0,
				$device_id: s
			}, ""), t !== s && t !== this.get_property("__alias") && (this.unregister(An), this.register({ distinct_id: t }));
			const o = (this.persistence.get_property("$user_state") || "anonymous") === ar, u = t !== s, c = !u && o;
			var a;
			if (u && !o && (null == (a = this.sessionRecording) || a.discardHeldDataOnStop()), u && o) {
				var h;
				const n = this.config.reuseAnonymousId ? { distinct_id: t } : {
					distinct_id: t,
					$anon_distinct_id: s
				};
				this.persistence.set_property(Jn, hr), this.setPersonPropertiesForFlags({
					$set: i || {},
					$set_once: e || {}
				}, !1), this.config.cookieWinsOnConflict && this.persistence.oh(), this.capture("$identify", n, {
					$set: i || {},
					$set_once: e || {}
				}) && (this.Nf = uu(t, i, e)), null == (h = this.featureFlags) || h.setAnonymousDistinctId(this.config.reuseAnonymousId ? void 0 : s);
			} else if (c) {
				this.persistence.set_property(Jn, hr);
				const s = i || {}, n = e || {};
				this.setPersonPropertiesForFlags({
					$set: s,
					$set_once: n
				}, !1), this.config.cookieWinsOnConflict && this.persistence.oh(), this.capture("$set", {
					$set: s,
					$set_once: n
				}) && (this.Nf = uu(t, i, e));
			} else (i || e) && this.setPersonProperties(i, e);
			u || n || r ? (this.reloadFeatureFlags(), this.featureFlags ? this.featureFlags.resetFlagCallReported() : this.unregister(_s)) : c && (i || e) && this.reloadFeatureFlags(), l = !0;
		} finally {
			o && this.persistence.hh(l);
		}
	}
	setPersonProperties(t, i) {
		if (!t && !i) return;
		if (!this.vv("posthog.setPersonProperties")) return;
		const e = uu(this.get_distinct_id(), t, i);
		this.Nf !== e ? (this.setPersonPropertiesForFlags({
			$set: t || {},
			$set_once: i || {}
		}, !0), this.capture("$set", {
			$set: t || {},
			$set_once: i || {}
		}) && (this.Nf = e)) : ts.info("A duplicate setPersonProperties call was made with the same properties. It has been ignored.");
	}
	unsetPersonProperties(t) {
		var i;
		const e = (x(t) ? t : [t]).filter((t) => R(t) && t.length > 0);
		0 !== e.length && this.vv("posthog.unsetPersonProperties") && (null == (i = this.featureFlags) || i.unsetPersonPropertiesForFlags(e, !0), this.capture("$set", { $unset: e }), this.Nf = null);
	}
	group(t, i, e) {
		var s;
		if (!t || !i) return void ts.error("posthog.group requires a group type and group key");
		null == (s = this.persistence) || s.syncCookieProperties(), this.Kf();
		const n = this.getGroups(), r = n[t] !== i;
		if (r && this.resetGroupPropertiesForFlags(t), this.register({ $groups: Ci(Ci({}, n), {}, { [t]: i }) }), (r || e) && this.fv()) {
			const s = {
				$group_type: t,
				$group_key: i
			};
			e && (s.$group_set = e), this.capture(pr, s);
		}
		e && this.setGroupPropertiesForFlags({ [t]: e }), r && !e && this.reloadFeatureFlags();
	}
	resetGroups() {
		this.register({ $groups: {} }), this.resetGroupPropertiesForFlags(), this.reloadFeatureFlags();
	}
	setPersonPropertiesForFlags(t, i = !0) {
		var e;
		null == (e = this.featureFlags) || e.setPersonPropertiesForFlags(t, i);
	}
	resetPersonPropertiesForFlags(t = !0) {
		var i;
		null == (i = this.featureFlags) || i.resetPersonPropertiesForFlags(t);
	}
	setGroupPropertiesForFlags(t, i = !0) {
		var e;
		this.vv("posthog.setGroupPropertiesForFlags") && (null == (e = this.featureFlags) || e.setGroupPropertiesForFlags(t, i));
	}
	resetGroupPropertiesForFlags(t) {
		var i;
		null == (i = this.featureFlags) || i.resetGroupPropertiesForFlags(t);
	}
	reset(t) {
		const i = D(t) ? t : null == t ? void 0 : t.resetDeviceID, e = D(t) || null == t ? void 0 : t.bootstrap;
		this.wv(i, !1, e);
	}
	wv(t, i = !1, e) {
		var s, n, r, o, l, a, h, u;
		if (ts.info("reset"), !this.__loaded) return ts.uninitializedWarning("posthog.reset");
		null == (s = this.Hf) || s.clearStoredReplayHandoff();
		const c = null == e ? void 0 : e.sessionID;
		this.config.bootstrap = e || (null == (n = this.vf) ? void 0 : n.bootstrap) || {}, null == (r = this.featureFlags) || null == (o = r.updateConfig) || o.call(r, this.config, this.Lh());
		const d = this.get_property(In), v = this.get_property(Fn), f = this.get_property(dn);
		null == (l = this.sessionRecording) || l.flushBeforeIdentityReset();
		const p = this.is_capturing(), _ = this.has_opted_out_capturing();
		var g;
		null == (a = this.exceptionObserver) || a.reset(), i || (this.consent.reset(), null == (g = this.deadClicksAutocapture) || g.discardPending()), i || !p || this.is_capturing() || console.warn("[PostHog.js]", "reset() cleared the stored consent, and capturing is now off because of `opt_out_capturing_by_default`. Call opt_in_capturing() again, and prefer calling reset() before opting in rather than after.");
		const m = null == (h = this.persistence) || null == (u = h.rh) ? void 0 : u.call(h), y = this.wf;
		this.wf = y || i;
		let b = !1;
		try {
			var w, S, E, k, x, T, P, C, R, I, F, M, j;
			if (null == (w = this.persistence) || w.clear(), null == (S = this.sessionPersistence) || S.clear(), this.If.clear(), this.yv(), O(f) || null == (I = this.persistence) || I.register({ $session_recording_remote_config: f }), null == (E = this.surveys) || E.reset(), null == (k = this.featureFlags) || k.reset(), null == (x = this.conversations) || x.reset(), null == (T = this.logs) || T.reset(), null == (P = this.metrics) || P.reset(), null == (C = this.persistence) || C.set_property("$user_state", "anonymous"), null == (R = this.sessionManager) || R.resetSessionId(), this.Nf = null, "always" === this.config.cookieless_mode) this.register_once({
				distinct_id: er,
				$device_id: null
			}, "");
			else {
				const i = this.config.get_device_id(Ar());
				this.register_once({
					distinct_id: i,
					$device_id: t ? i : d
				}, ""), t || O(v) || this.register({ [Fn]: v });
			}
			if (this.register({ $last_posthog_reset: (/* @__PURE__ */ new Date()).toISOString() }, 1), e) {
				if (e.distinctID && !this.hf() && (null == (j = this.persistence) || j.set_property("$user_state", e.isIdentifiedID ? "identified" : "anonymous"), this.register({ distinct_id: e.distinctID })), null == (F = this.featureFlags) || F.initialize(), !A(c) && !(null == (M = this.sessionManager) ? void 0 : M.setBootstrapSessionId(c, !0))) {
					const t = Ci({}, e);
					delete t.sessionID, this.config.bootstrap = t;
				}
			}
			delete this.config.identity_distinct_id, delete this.config.identity_hash, delete this.config.identity_claims, b = !0;
		} finally {
			var D, N;
			this.wf = y, m && (null == (D = this.persistence) || null == (N = D.hh) || N.call(D, b));
		}
		var L;
		this.es && (null == (L = this.conversations) || L.onRemoteConfig(this.es)), !i && _ && this.Sv(), this.reloadFeatureFlags();
	}
	shutdown(t) {
		var i = this;
		return J(function* () {
			if (!i.__loaded) return void ts.uninitializedWarning("posthog.shutdown");
			i.Tf = !0, clearTimeout(i.Gf), i.Gf = void 0;
			const t = i.sv;
			i.sv = void 0;
			for (const e of [
				() => {
					var t;
					return null == (t = i.sessionRecording) ? void 0 : t.dispose();
				},
				() => {
					var t;
					return null == (t = i.logs) ? void 0 : t.flushLogs("sendBeacon");
				},
				() => {
					var t;
					return null == (t = i.metrics) ? void 0 : t.flush("sendBeacon");
				},
				() => {
					var t;
					return null == (t = i.metrics) ? void 0 : t.dispose();
				},
				() => {
					var t;
					return null == (t = i.logs) ? void 0 : t.dispose();
				},
				() => {
					var t;
					return null == (t = i.exceptionObserver) ? void 0 : t.dispose();
				},
				() => {
					var t;
					return null == (t = i.surveys) ? void 0 : t.dispose();
				},
				() => {
					var t;
					return null == (t = i.autocapture) ? void 0 : t.dispose();
				},
				() => {
					var t;
					return null == (t = i.webVitalsAutocapture) ? void 0 : t.dispose();
				},
				() => null == t ? void 0 : t(),
				() => {
					var t;
					return null == (t = i.Bf) ? void 0 : t.unload();
				},
				() => {
					var t;
					return null == (t = i.Hf) ? void 0 : t.unload();
				},
				() => {
					var t;
					return null == (t = i.featureFlags) ? void 0 : t.destroy();
				},
				() => {
					var t;
					return null == (t = i.persistence) ? void 0 : t.destroy();
				},
				() => {
					var t;
					return null == (t = i.sessionPersistence) ? void 0 : t.destroy();
				}
			]) try {
				const t = e();
				t && T(t.then) && t.then(void 0, (t) => {
					ts.error("Error during shutdown", t);
				});
			} catch (t) {
				ts.error("Error during shutdown", t);
			}
		})();
	}
	setIdentity(t, i) {
		var e;
		delete this.config.identity_claims, this.config.identity_distinct_id = t, this.config.identity_hash = i, this.alias(t), null == (e = this.conversations) || e.xv();
	}
	clearIdentity() {
		var t;
		delete this.config.identity_distinct_id, delete this.config.identity_hash, delete this.config.identity_claims, null == (t = this.conversations) || t.$v();
	}
	get_distinct_id() {
		return this.get_property("distinct_id");
	}
	getGroups() {
		return this.get_property("$groups") || {};
	}
	get_session_id() {
		var t, i;
		return null !== (t = null == (i = this.sessionManager) ? void 0 : i.checkAndGetSessionAndWindowId(!0).sessionId) && void 0 !== t ? t : "";
	}
	get_session_replay_url(t) {
		if (!this.sessionManager) return "";
		const { sessionId: i, sessionStartTimestamp: e } = this.sessionManager.checkAndGetSessionAndWindowId(!0);
		let s = this.requestRouter.endpointFor("ui", `/project/${this.config.token}/replay/${i}`);
		if ((null == t ? void 0 : t.withTimestamp) && e) {
			var n;
			const i = null !== (n = t.timestampLookBack) && void 0 !== n ? n : 10;
			if (!e) return s;
			s += `?t=${Math.max(Math.floor(((/* @__PURE__ */ new Date()).getTime() - e) / 1e3) - i, 0)}`;
		}
		return s;
	}
	alias(t, i) {
		return t === this.get_property("$people_distinct_id") ? (ts.critical("Attempting to create alias for existing People user - aborting."), -2) : this.vv("posthog.alias") ? (O(i) && (i = this.get_distinct_id()), t !== i ? (this.bv(An, t), this.capture("$create_alias", {
			alias: t,
			distinct_id: i
		})) : (ts.warn("alias matches current distinct_id - skipping api call."), this.identify(t), -1)) : void 0;
	}
	set_config(t) {
		const i = Ci({}, this.config);
		if (P(t)) {
			var e, s, n, r, o, l, a, h, u, c, d, v, f, p, _, g;
			const E = pc(t);
			mr(this.config, E);
			const k = this.xf();
			if (this.persistence) {
				const t = "sessionStorage" === this.config.persistence || "memory" === this.config.persistence;
				var m, y;
				if (t && this.sessionPersistence !== this.persistence && (null == (m = this.sessionPersistence) || m.remove(), null == (y = this.sessionPersistence) || y.destroy()), this.persistence.update_config(this.config, i, k), t) this.sessionPersistence = this.persistence;
				else if (this.sessionPersistence === this.persistence) this.sessionPersistence = new Pa(Ci(Ci({}, this.config), {}, { persistence: "sessionStorage" }), k, !1);
				else {
					var b;
					null == (b = this.sessionPersistence) || b.update_config(Ci(Ci({}, this.config), {}, { persistence: "sessionStorage" }), Ci(Ci({}, i), {}, { persistence: "sessionStorage" }), k);
				}
			}
			const x = this.jf(this.config.debug);
			var w, S;
			D(x) && (this.config.debug = x), D(this.config.debug) && (this.config.debug ? (Ms.DEBUG = !0, Ur.Ce() && Ur.Te("ph_debug", !0), ts.info("set_config", {
				config: t,
				oldConfig: i,
				newConfig: Ci({}, this.config)
			})) : (Ms.DEBUG = !1, Ur.Ce() && Ur.Ae("ph_debug"))), null == (e = this.featureFlags) || null == (s = e.updateConfig) || s.call(e, this.config, this.Lh()), null == (n = this.exceptionObserver) || n.onConfigChange(E, i), null == (r = this.exceptions) || r.onConfigChange(), null == (o = this.metrics) || o.onConfigChange(), null == (l = this.webMCP) || l.startIfEnabled(), (t.disable_session_recording || "memory" === t.persistence || t.before_send || null != (a = t.session_recording) && a.selectMaskingFn) && (null == (w = this.Hf) || w.clearStoredReplayHandoff()), null == (h = this.sessionRecording) || h.startIfEnabledOrStop(), null == (u = this.tracingHeaders) || u.startIfEnabledOrStop(), null == (c = this.autocapture) || c.startIfEnabled(), null == (d = this.heatmaps) || d.startIfEnabled(), null == (v = this.webVitalsAutocapture) || v.startIfEnabledOrStop(), ("capture_pageview" in t || "disable_capture_url_hashes" in t) && (null == (S = this.historyAutocapture) || S.startIfEnabledOrStop()), null == (f = this.exceptionObserver) || f.startIfEnabledOrStop(), null == (p = this.deadClicksAutocapture) || p.startIfEnabledOrStop(), null == (_ = this.surveys) || _.loadIfEnabled(), this.kf(), null == (g = this.externalIntegrations) || g.startIfEnabledOrStop(), !i.segment && this.config.segment && this.persistence && Il(this, Wu, !1);
		}
	}
	_overrideSDKInfo(t, i) {
		Ms.LIB_NAME = t, Ms.LIB_VERSION = i;
	}
	startSessionRecording(t) {
		const i = !0 === t, e = {
			sampling: i || !!(null == t ? void 0 : t.sampling),
			linked_flag: i || !!(null == t ? void 0 : t.linked_flag),
			url_trigger: i || !!(null == t ? void 0 : t.url_trigger),
			event_trigger: i || !!(null == t ? void 0 : t.event_trigger)
		};
		var s, n, r, o, l;
		Object.values(e).some(Boolean) && (null == (s = this.sessionManager) || s.checkAndGetSessionAndWindowId(), e.sampling && (null == (n = this.sessionRecording) || n.overrideSampling()), e.linked_flag && (null == (r = this.sessionRecording) || r.overrideLinkedFlag()), e.url_trigger && (null == (o = this.sessionRecording) || o.overrideTrigger("url")), e.event_trigger && (null == (l = this.sessionRecording) || l.overrideTrigger("event")));
		this.set_config({ disable_session_recording: !1 });
	}
	stopSessionRecording() {
		this.set_config({ disable_session_recording: !0 });
	}
	sessionRecordingStarted() {
		var t;
		return !!(null == (t = this.sessionRecording) ? void 0 : t.started);
	}
	markUserActivity(t) {
		var i;
		if (!this.__loaded || !this.sessionManager || !this.is_capturing() || this.hf() || "visible" !== (null == s ? void 0 : s.visibilityState)) return;
		const e = Date.now(), n = e - this.Pf;
		n >= 0 && 1e3 > n || (this.Pf = e, this.sessionManager.checkAndGetSessionAndWindowId(!1), null != (i = this.sessionRecording) && i.started && this.sessionRecording.tryAddCustomEvent("$user_activity", { reason: R(t) && tc.test(t) ? t : void 0 }));
	}
	captureException(t, i) {
		try {
			if (!this.exceptions) return;
			const e = this.exceptions.buildProperties(t, {
				handled: !0,
				syntheticException: /* @__PURE__ */ new Error("PostHog syntheticException")
			});
			return this.exceptions.sendExceptionEvent(Ci(Ci({}, e), i));
		} catch (t) {
			return;
		}
	}
	addExceptionStep(t, i) {
		var e;
		null == (e = this.exceptions) || e.addExceptionStep(t, i);
	}
	captureLog(t) {
		var i;
		null == (i = this.logs) || i.captureLog(t);
	}
	get logger() {
		var t, e;
		return null !== (t = null == (e = this.logs) ? void 0 : e.logger) && void 0 !== t ? t : i.Cv;
	}
	startExceptionAutocapture(t) {
		this.set_config({ capture_exceptions: null == t || t });
	}
	stopExceptionAutocapture() {
		this.set_config({ capture_exceptions: !1 });
	}
	loadToolbar(t) {
		var i, e;
		return null !== (i = null == (e = this.toolbar) ? void 0 : e.loadToolbar(t)) && void 0 !== i && i;
	}
	get_property(t) {
		var i;
		return null == (i = this.persistence) ? void 0 : i.props[t];
	}
	getSessionProperty(t) {
		var i;
		return null == (i = this.sessionPersistence) ? void 0 : i.props[t];
	}
	toString() {
		var t;
		let i = null !== (t = this.config.name) && void 0 !== t ? t : ac;
		return i !== ac && (i = "posthog." + i), i;
	}
	_isIdentified() {
		var t, i;
		return "identified" === (null == (t = this.persistence) ? void 0 : t.get_property("$user_state")) || "identified" === (null == (i = this.sessionPersistence) ? void 0 : i.get_property("$user_state"));
	}
	fv() {
		var t, i;
		return !("never" === this.config.person_profiles || "identified_only" === this.config.person_profiles && !this._isIdentified() && C(this.getGroups()) && !(null == (t = this.persistence) || null == (t = t.props) ? void 0 : t.__alias) && !(null == (i = this.persistence) || null == (i = i.props) ? void 0 : i.$epp));
	}
	hv() {
		return !0 === this.config.capture_pageleave || "if_capture_pageview" === this.config.capture_pageleave && !!this.config.capture_pageview;
	}
	createPersonProfile() {
		this.fv() || this.vv("posthog.createPersonProfile") && this.setPersonProperties({}, {});
	}
	setInternalOrTestUser() {
		this.vv("posthog.setInternalOrTestUser") && this.setPersonProperties({ $internal_or_test_user: !0 });
	}
	vv(t) {
		return "never" === this.config.person_profiles ? (ts.error(t + " was called, but process_person is set to \"never\". This call will be ignored."), !1) : (this.mf(), this.bv(ir, !0), !0);
	}
	xf() {
		if ("always" === this.config.cookieless_mode) return !0;
		const t = this.consent.isOptedOut();
		return this.config.disable_persistence || t && !(!this.config.opt_out_persistence_by_default && "on_reject" !== this.config.cookieless_mode);
	}
	kf() {
		var t, i;
		const e = this.xf();
		var s, n, r, o, l, a, h;
		if (this.consent.isOptedOut()) null == (s = this.Hf) || s.clearReplayRetries();
		else if (e) {
			var u;
			null == (u = this.Hf) || u.clearStoredReplayHandoff();
		}
		return this.is_capturing() || (null == (n = this.logs) || n.Tv(), null == (r = this.heatmaps) || r.discardPending(), null == (o = this.deadClicksAutocapture) || o.discardPending(), null == (l = this.exceptionObserver) || l.reset()), (null == (t = this.persistence) ? void 0 : t.ao) !== e && (null == (a = this.persistence) || a.set_disabled(e)), (null == (i = this.sessionPersistence) ? void 0 : i.ao) !== e && (null == (h = this.sessionPersistence) || h.set_disabled(e)), this.yv(), e;
	}
	opt_in_capturing(t) {
		var e, s, n;
		if ("always" === this.config.cookieless_mode) return void ts.warn(Gu);
		if (this.hf()) {
			var r, o, l, a, h, u;
			null == (r = this.sessionRecording) || r.dispose({ discardBufferedEvents: !0 }), this.wv(!0, !0), null == (o = this.sessionManager) || o.destroy(), null == (l = this.pageViewManager) || l.destroy(), this.sessionManager = new tu(this), this.pageViewManager = new jl(this), this.persistence && (this.sessionPropsManager = new ou(this, this.sessionManager, this.persistence));
			const t = null !== (a = null == (h = vc(this.config)) ? void 0 : h.sessionRecording) && void 0 !== a ? a : null == (u = i.__defaultExtensionClasses) ? void 0 : u.sessionRecording;
			var c, d;
			t && (this.sessionRecording = this.cf(this.sessionRecording, new t(this)), this.es && (null == (c = this.sessionRecording) || null == (d = c.onRemoteConfig) || d.call(c, this.es)));
		}
		const v = 1 === this.consent.consent;
		var f, p, _, g, m;
		v ? this._f() : (null == (f = this.heatmaps) || f.discardPending(), null == (p = this.deadClicksAutocapture) || p.discardPending()), this.consent.optInOut(!0), this.kf(), this.lv(), null == (e = this.sessionRecording) || e.startIfEnabledOrStop(), "on_reject" == this.config.cookieless_mode && (null == (_ = this.surveys) || _.loadIfEnabled(), null == (g = this.conversations) || g.loadIfEnabled()), v || !O(null == t ? void 0 : t.captureEventName) && !(null == t ? void 0 : t.captureEventName) || this.capture(null !== (m = null == t ? void 0 : t.captureEventName) && void 0 !== m ? m : "$opt_in", null == t ? void 0 : t.captureProperties, { send_instantly: !0 }), null == (s = this.persistence) || s.syncCookieProperties(), this.Kf(), null == (n = this.featureFlags) || n.sendFlagCallsPendingCapture(), this.config.capture_pageview && this.av();
	}
	opt_out_capturing() {
		var t;
		if ("always" !== this.config.cookieless_mode) {
			if ("on_reject" !== this.config.cookieless_mode && !this.has_opted_out_capturing()) try {
				var i;
				null == (i = this.sessionRecording) || i.stopBeforeOptOut();
			} catch (t) {
				ts.error("could not hand over session recording data before opting out", t);
			}
			var e, s;
			if (null == (t = this.exceptionObserver) || t.reset(), this.consent.optInOut(!1), this.kf(), "on_reject" === this.config.cookieless_mode) "$posthog_cookieless" !== this.get_distinct_id() && (null == (e = this.deadClicksAutocapture) || e.discardPending()), this.Sf();
			else null == (s = this.sessionRecording) || s.startIfEnabledOrStop();
		} else ts.warn(Gu);
	}
	Sf() {
		var t, i, e;
		const s = this.sessionRecording;
		s?.dispose({ discardBufferedEvents: !0 }), null == (t = this.heatmaps) || t.discardPending(), "$posthog_cookieless" !== this.get_distinct_id() && this.wv(!0, !0), this.register({
			distinct_id: er,
			$device_id: null
		}), this.af(s), this.sessionRecording = void 0, null == (i = this.sessionManager) || i.destroy(), null == (e = this.pageViewManager) || e.destroy(), this.sessionManager = void 0, this.sessionPropsManager = void 0, this.config.capture_pageview && this.av(), this.lv();
	}
	has_opted_in_capturing() {
		return this.consent.isOptedIn();
	}
	has_opted_out_capturing() {
		return this.consent.isOptedOut();
	}
	get_explicit_consent_status() {
		const t = this.consent.consent;
		return 1 === t ? "granted" : 0 === t ? "denied" : "pending";
	}
	is_capturing() {
		return !this.wf && ("always" === this.config.cookieless_mode || ("on_reject" === this.config.cookieless_mode ? this.consent.isRejected() || this.consent.isOptedIn() : !this.has_opted_out_capturing()));
	}
	clear_opt_in_out_capturing() {
		var t;
		this.consent.reset(), null == (t = this.deadClicksAutocapture) || t.discardPending(), this.kf(), this.Sv();
	}
	Sv() {
		var t;
		this.has_opted_out_capturing() || null == (t = this.sessionRecording) || t.startIfEnabledOrStop();
	}
	_is_bot() {
		return e ? au(e, this.config.custom_blocked_useragents) : void 0;
	}
	av() {
		s && ("visible" === s.visibilityState ? this.Ff || (this.Ff = !0, this.capture(dr, { title: s.title }, { send_instantly: !0 }), this.Df && (s.removeEventListener(ws, this.Df), this.Df = null)) : this.Df || (this.Df = this.av.bind(this), kr(s, ws, this.Df)));
	}
	debug(i) {
		!1 === i ? (t?.console.log("You've disabled debug mode."), this.set_config({ debug: !1 })) : (t?.console.log("You're now in debug mode. All calls to PostHog will be logged in your console.\nYou can disable this with `posthog.debug(false)`."), this.set_config({ debug: !0 }));
	}
	Lh() {
		const t = this.vf || {};
		return "advanced_disable_flags" in t ? !!t.advanced_disable_flags : !1 !== this.config.advanced_disable_flags ? !!this.config.advanced_disable_flags : !0 === this.config.advanced_disable_decide ? (ts.warn("Config field 'advanced_disable_decide' is deprecated. Please use 'advanced_disable_flags' instead. The old field will be removed in a future major version."), !0) : function(t, i, e, s, n) {
			const r = i in t && !A(t[i]), o = e in t && !A(t[e]);
			return r ? t[i] : !!o && (n && n.warn(`Config field '${e}' is deprecated. Please use '${i}' instead. The old field will be removed in a future major version.`), t[e]);
		}(t, "advanced_disable_flags", "advanced_disable_decide", 0, ts);
	}
	xt(t, i) {
		var e;
		if (A(this.config.before_send)) return t;
		const s = Object.keys(null !== (e = t.properties) && void 0 !== e ? e : {}).filter(L), n = x(this.config.before_send) ? this.config.before_send : [this.config.before_send];
		let r = t;
		for (const e of n) try {
			if (r = e(r), A(r)) {
				const i = `Event '${t.event}' was rejected in beforeSend function`;
				return N(t.event) ? ts.warn(`${i}. This can cause unexpected behavior.`) : ts.info(i), null;
			}
			r.properties && !C(r.properties) || ts.warn(`Event '${t.event}' has no properties after beforeSend function, this is likely an error.`);
		} catch (e) {
			return ts.error(`Error in beforeSend function for event '${t.event}':`, e), i?.(), null;
		}
		for (const i of s) if (r.properties && A(r.properties[i])) return ts.warn(`Event '${t.event}' had its '${i}' property removed in a beforeSend function. This property is required for ingestion, so the event will be dropped.`), null;
		return r;
	}
	getPageViewId() {
		var t;
		return null == (t = this.pageViewManager.uc) ? void 0 : t.pageViewId;
	}
	captureTraceFeedback(t, i) {
		this.capture("$ai_feedback", {
			$ai_trace_id: String(t),
			$ai_feedback_text: i
		});
	}
	captureTraceMetric(t, i, e) {
		this.capture("$ai_metric", {
			$ai_trace_id: String(t),
			$ai_metric_name: i,
			$ai_metric_value: String(e)
		});
	}
	jf(t) {
		const i = D(t) && !t, e = Ur.Ce() && "true" === Ur.Ie("ph_debug");
		return !i && (!!e || t);
	}
};
gc.__defaultExtensionClasses = {}, gc.Cv = (() => {
	const t = () => {};
	return {
		trace: t,
		debug: t,
		info: t,
		warn: t,
		error: t,
		fatal: t
	};
})(), function(t, i) {
	for (let e = 0; i.length > e; e++) t.prototype[i[e]] = br(t.prototype[i[e]]);
}(gc, ["identify"]);
var mc = ["[data-ph-capture-value]"];
var yc = class {
	constructor(t) {
		this._instance = t;
	}
	refresh(t) {
		var i;
		const e = this._instance.config, s = P(e.autocapture) ? e.autocapture : void 0;
		t.enabled = !!e.autocapture, t.rageclick = e.rageclick, t.maskAllElementAttributes = e.mask_all_element_attributes, t.maskAllText = e.mask_all_text, t.disableCaptureUrlHashes = e.disable_capture_url_hashes, t.getCurrentUrl = e.get_current_url, t.remoteRequestsDisabled = this._instance.Lh(), t.url_allowlist = null == s ? void 0 : s.url_allowlist, t.url_ignorelist = null == s ? void 0 : s.url_ignorelist, t.dom_event_allowlist = null == s ? void 0 : s.dom_event_allowlist, t.element_allowlist = null == s ? void 0 : s.element_allowlist, t.css_selector_allowlist = null == s ? void 0 : s.css_selector_allowlist, t.css_selector_ignorelist = null == s ? void 0 : s.css_selector_ignorelist, t.element_attribute_ignorelist = null == s ? void 0 : s.element_attribute_ignorelist, t.capture_copied_text = null == s ? void 0 : s.capture_copied_text, t.capture_value_css_selector_allowlist = null !== (i = null == s ? void 0 : s.capture_value_css_selector_allowlist) && void 0 !== i ? i : mc;
	}
};
var bc = (t) => {
	for (; null == t ? void 0 : t.__rrweb_original__;) t = t.__rrweb_original__;
	return t;
};
var wc = (t) => {
	var i;
	return T(t) ? null !== (i = t.__posthog_layer__) && void 0 !== i ? i : t.__rrweb_layer__ : void 0;
};
var $c = (t, i) => {
	try {
		return t();
	} catch (t) {
		return i;
	}
};
var Sc = (t, i) => $c(() => t(i()), void 0);
var Ec = (t) => $c(() => T(t) && T(t.call), !1);
var kc = (t, i) => $c(() => {
	t.__POSTHOG_INSTRUMENTED__ = !0, Object.defineProperty(t, "__posthog_layer__", {
		enumerable: !1,
		value: i
	});
}, void 0);
var xc = (t, i, e, s) => {
	$c(() => {
		delete e.__POSTHOG_INSTRUMENTED__;
	}, void 0), $c(() => {
		const n = t[i];
		if (n === e) return void (t[i] = s.next);
		const r = [];
		let o = wc(n);
		for (; o && -1 === r.indexOf(o);) {
			if (o.next === e) return void ((o.checksNext || Ec(s.next)) && (o.next = s.next));
			r.push(o), o = wc(o.next);
		}
	}, void 0);
};
var Tc = is("[ExceptionAutocapture]");
var Pc;
var Cc = () => {};
var Oc = (t) => {
	var i;
	if ("function" == typeof t) return null !== (i = t.__posthog_layer__) && void 0 !== i ? i : t.__rrweb_layer__;
};
function Rc(t, i, e) {
	try {
		if (!(i in t)) return Cc;
		const s = { next: t[i] }, n = e(function(...t) {
			return s.next.apply(this, t);
		});
		return "function" == typeof n && (n.prototype = n.prototype || {}, Object.defineProperties(n, {
			__posthog_wrapped__: {
				enumerable: !1,
				value: !0
			},
			__posthog_layer__: {
				enumerable: !1,
				value: s
			}
		})), t[i] = n, () => {
			if (t[i] === n) return void (t[i] = s.next);
			let e = t[i], r = Oc(e);
			for (; r;) {
				if (r.next === n) return void (r.next = s.next);
				e = r.next, r = Oc(e);
			}
		};
	} catch (t) {
		return Cc;
	}
}
var Ic = is("[TracingHeaders]");
var Fc = (t, i) => (null == t ? void 0 : t.then) ? t.then(i) : i(t);
var Ac = () => typeof window > "u" ? void 0 : window;
var Mc = 9e5;
var jc = [
	"CLS",
	"FCP",
	"INP",
	"LCP"
];
var Dc = ["INP", "LCP"];
var Nc = [
	"interactionTarget",
	"interactionType",
	"inputDelay",
	"processingDuration",
	"presentationDelay",
	"loadState",
	"target",
	"url",
	"timeToFirstByte",
	"resourceLoadDelay",
	"resourceLoadDuration",
	"elementRenderDelay",
	"largestShiftTarget",
	"largestShiftTime",
	"largestShiftValue",
	"firstByteToFCP"
];
var Lc = class {
	constructor(t) {
		this.ne = t, this.name = "webVitalsAutocapture", this.mo = !1, this.Mv = !1, this.Lu = !1, this.Iv = 0, this.xe = {
			navigationKey: void 0,
			url: void 0,
			metrics: [],
			firstMetricTimestamp: void 0
		}, this.Ev = (t = !1) => {
			var i;
			const e = this.xe;
			this.bi(), 0 !== e.metrics.length && (null == (i = this.Xa) || i.capture("$web_vitals", Ci({ $current_url: e.url }, e.metrics.reduce((t, i) => Ci(Ci({}, t), {}, {
				[`$web_vitals_${i.name}_event`]: Ci({}, i),
				[`$web_vitals_${i.name}_value`]: i.value
			}), {})), t ? { delivery: "unload" } : void 0));
		}, this.Av = (t) => {
			if (!this.Xa || this.mo || !this.isEnabled) return;
			if (this.xe = this.xe || {
				navigationKey: void 0,
				url: void 0,
				metrics: [],
				firstMetricTimestamp: void 0
			}, A(null == t ? void 0 : t.name) || A(null == t ? void 0 : t.value)) return void this.Xa.logger.error("[Web Vitals] Invalid metric received", t);
			const i = "string" == typeof t.navigationURL ? t.navigationURL : void 0, e = this.Rv(i);
			if (O(e)) return;
			const s = M(t.navigationId) || "string" == typeof t.navigationId ? `navigation:${t.navigationId}` : `url:${e}`;
			if (this.Ov && t.value >= this.Ov) return void this.Xa.logger.error("[Web Vitals] Ignoring metric with value >= " + this.Ov, t);
			if (this.xe.navigationKey !== s) {
				if (this.Ev(), this.mo) return;
				this.Pv = setTimeout(this.Ev, this.flushToCaptureTimeoutMs);
			}
			O(this.xe.navigationKey) && (this.xe.navigationKey = s, this.xe.url = e), this.xe.firstMetricTimestamp = O(this.xe.firstMetricTimestamp) ? Date.now() : this.xe.firstMetricTimestamp;
			const n = this.Xa.session, r = Ci(Ci(Ci({}, t), i ? { navigationURL: e } : {}), {}, {
				$current_url: e,
				timestamp: Date.now()
			});
			if (delete r.entries, P(t.attribution) && this.attributionMetrics.indexOf(t.name) > -1) {
				const i = {};
				for (const e of Nc) {
					const s = "url" === e && "string" == typeof t.attribution[e] ? this.Rv(t.attribution[e]) : t.attribution[e];
					O(s) || (i[e] = s);
				}
				r.attribution = i;
			} else delete r.attribution;
			null != n && n.sessionId && n.windowId && (r.$session_id = n.sessionId, r.$window_id = n.windowId), this.xe.metrics.push(r), this.xe.metrics.length === this.allowedMetrics.length && this.Ev();
		}, this.Ci = () => {
			var t;
			"hidden" === (null == (t = Ac()) ? void 0 : t.document.visibilityState) && this.Ev(!0);
		}, this.wi = () => this.Ev(!0), this.Fv = (t) => {
			var i;
			if (this.mo || this.Lu || !this.isEnabled) return;
			let e, s, n, r, o = !1;
			if (!O(t)) {
				const i = t.withoutAttribution, l = this.attributionMetrics;
				o = !O(i), e = l.indexOf("LCP") > -1 ? t.onLCP : (null == i ? void 0 : i.onLCP) || t.onLCP, s = l.indexOf("CLS") > -1 ? t.onCLS : (null == i ? void 0 : i.onCLS) || t.onCLS, n = l.indexOf("FCP") > -1 ? t.onFCP : (null == i ? void 0 : i.onFCP) || t.onFCP, r = l.indexOf("INP") > -1 ? t.onINP : (null == i ? void 0 : i.onINP) || t.onINP;
			}
			if (!(e && s && n && r)) return void (null == (i = this.Xa) || i.logger.error("[Web Vitals] callbacks not loaded - not starting"));
			const l = { reportSoftNavs: this.useSoftNavs }, a = o && this.attributionMetrics.indexOf("INP") > -1 ? Ci(Ci({}, l), {}, { includeProcessedEventEntries: !1 }) : l;
			if (this.allowedMetrics.indexOf("LCP") > -1 && e(this.Av.bind(this), l), this.allowedMetrics.indexOf("CLS") > -1 && s(this.Av.bind(this), l), this.allowedMetrics.indexOf("FCP") > -1 && n(this.Av.bind(this), l), this.allowedMetrics.indexOf("INP") > -1 && r(this.Av.bind(this), a), this.mo) return;
			const h = Ac();
			kr(null == h ? void 0 : h.document, ws, this.Ci), kr(h, "pagehide", this.wi), this.Lu = !0;
		};
	}
	setup(t) {
		if (!this.mo) return this.Xa = t, Fc(t.kv.initialize(), () => {
			if (this.mo) return;
			this.Mv = !!t.kv.get($s);
			const i = this.Iv, e = t.onRemoteConfig((t) => this.onRemoteConfig(t));
			this.mo ? e.dispose() : (this.vu = e, this.Iv === i && this.startIfEnabled());
		});
	}
	dispose() {
		var t;
		if (this.mo) return;
		this.mo = !0, null == (t = this.vu) || t.dispose();
		const i = Ac();
		i?.document.removeEventListener("visibilitychange", this.Ci), i?.removeEventListener("pagehide", this.wi), this.bi(), this.Xa = void 0;
	}
	clearPendingMetrics() {
		this.bi();
	}
	get Dv() {
		return this.ne.getConfig().capture_performance;
	}
	get allowedMetrics() {
		var t, i;
		const e = P(this.Dv) ? null == (t = this.Dv) ? void 0 : t.web_vitals_allowed_metrics : void 0;
		return A(e) ? (null == (i = this.Xa) ? void 0 : i.kv.get("$web_vitals_allowed_metrics")) || jc : e;
	}
	get flushToCaptureTimeoutMs() {
		return (P(this.Dv) ? this.Dv.web_vitals_delayed_flush_ms : void 0) || 5e3;
	}
	get attributionMetrics() {
		const t = P(this.Dv) ? this.Dv.web_vitals_attribution : void 0;
		return D(t) ? t ? jc : [] : x(t) ? t : Dc;
	}
	get useAttribution() {
		return this.attributionMetrics.length > 0;
	}
	get useSoftNavs() {
		const t = P(this.Dv) ? this.Dv.__preview_web_vitals_soft_navs : void 0;
		return null != t && t;
	}
	get Ov() {
		const t = P(this.Dv) && M(this.Dv.__web_vitals_max_value) ? this.Dv.__web_vitals_max_value : Mc;
		return t > 0 && 6e4 >= t ? Mc : t;
	}
	get isEnabled() {
		var t;
		const i = null == (t = typeof location > "u" ? void 0 : location) ? void 0 : t.protocol;
		var e;
		if ("http:" !== i && "https:" !== i) return null == (e = this.Xa) || e.logger.info("[Web Vitals] disabled on non-http/https protocols"), !1;
		const s = P(this.Dv) ? this.Dv.web_vitals : D(this.Dv) ? this.Dv : void 0;
		return D(s) ? s : this.Mv;
	}
	startIfEnabled() {
		this.Xa && !this.mo && this.isEnabled && !this.Lu && (this.Iv++, this.Xa.logger.info("[Web Vitals] enabled, starting..."), this.ne.loadObservers(() => this.Lv, this.Fv));
	}
	startIfEnabledOrStop() {
		this.isEnabled ? this.startIfEnabled() : this.bi();
	}
	onRemoteConfig(t) {
		if (!this.Xa || this.mo || !t.ok) return;
		const i = t.config;
		if (!("capturePerformance" in i)) return;
		const e = P(i.capturePerformance) && !!i.capturePerformance.web_vitals, s = P(i.capturePerformance) ? i.capturePerformance.web_vitals_allowed_metrics : void 0;
		this.Xa.kv.set({
			[$s]: e,
			[Ss]: s
		}), this.Mv = e, this.startIfEnabled();
	}
	get Lv() {
		return this.useSoftNavs ? this.useAttribution ? "web-vitals-with-attribution-soft-navs" : "web-vitals-soft-navs" : this.useAttribution ? "web-vitals-with-attribution" : "web-vitals";
	}
	Rv(t) {
		var i, e;
		const s = t || (null == (i = Ac()) ? void 0 : i.location.href);
		if (!s) return void (null == (e = this.Xa) || e.logger.error("[Web Vitals] Could not determine current URL"));
		const n = this.ne.getConfig(), r = n.disable_capture_url_hashes ? wi(s) : s, o = n.custom_personal_data_properties;
		return Kl(r, n.mask_personal_data_properties ? [...Gl, ...o || []] : [], ql);
	}
	bi() {
		clearTimeout(this.Pv), this.Pv = void 0, this.xe = {
			navigationKey: void 0,
			url: void 0,
			metrics: [],
			firstMetricTimestamp: void 0
		};
	}
};
var Bc = is("[SessionRecording]");
var Uc = [
	or,
	lr,
	pn,
	_n,
	gn,
	mn,
	yn,
	bn,
	wn
];
function zc(t, i) {
	return i.some((i) => function(t, i) {
		const e = i.split("*");
		if (1 === e.length) return t === i;
		const s = e[0], n = e[e.length - 1];
		if (s.length + n.length > t.length || t.slice(0, s.length) !== s) return !1;
		const r = t.length - n.length;
		if (t.slice(r) !== n) return !1;
		let o = s.length;
		for (let i = 1; e.length - 1 > i; i++) {
			const s = e[i], n = t.indexOf(s, o);
			if (-1 === n || n + s.length > r) return !1;
			o = n + s.length;
		}
		return !0;
	}(t, i));
}
var Hc = [
	"$current_url",
	"$pathname",
	"$referrer",
	"$referring_domain",
	"$session_entry_url",
	"$session_entry_pathname",
	"$session_entry_referrer",
	"$session_entry_referring_domain"
];
var qc = is("[Heatmaps]");
function Wc(t) {
	return P(t) && "clientX" in t && "clientY" in t && M(t.clientX) && M(t.clientY);
}
function Vc(t) {
	return x(t) && t.every((t) => R(t) && t.length > 0);
}
var Gc = is("[Product Tours]");
var Kc = [
	Vn,
	Gn,
	Kn,
	Un
];
var Jc = [
	"ph_product_tour_shown_",
	"ph_product_tour_completed_",
	"ph_product_tour_dismissed_",
	"ph_last_seen_tour_date_"
];
var Yc = is("[SiteApps]");
var Qc = "Error while initializing PostHog app with config id ";
function Xc(t, i, e) {
	if (A(t)) return !1;
	switch (e) {
		case "exact": return t === i;
		case "contains": {
			const e = i.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/_/g, ".").replace(/%/g, ".*");
			return new RegExp(e, "i").test(t);
		}
		case "regex": return Qs(t, i);
		default: return !1;
	}
}
var Zc = class {
	constructor(t) {
		this.xo = t, this.Al = /* @__PURE__ */ new Set(), this.Rl = /* @__PURE__ */ new Set(), this.Ol = new Yh(), this.Pl = (t, i) => this.Fl(t, i) && this.Dl(t, i) && this.Ll(t, i) && this.Nl(t, i), this.Fl = (t, i) => !(null == i ? void 0 : i.event) || (null == t ? void 0 : t.event) === (null == i ? void 0 : i.event);
	}
	init() {
		var t, i;
		O(null == (t = this.xo) ? void 0 : t.subscribeCapture) || (this.jl = null == (i = this.xo) ? void 0 : i.subscribeCapture((t, i) => {
			this.on(t, i);
		}));
	}
	dispose() {
		var t, i, e;
		null == (t = this.jl) || t.call(this), this.jl = void 0, null == (i = this.xo) || null == (e = i.setElementSelectors) || e.call(i, /* @__PURE__ */ new Set(), this), this.Ol = new Yh();
	}
	register(t) {
		var i, e;
		if (!O(null == (i = this.xo) ? void 0 : i.subscribeCapture) && (t.forEach((t) => {
			var i;
			this.Al.add(t), null == (i = t.steps) || i.forEach((t) => {
				this.Rl.add((null == t ? void 0 : t.event) || "");
			});
		}), null == (e = this.xo) ? void 0 : e.setElementSelectors)) {
			const t = /* @__PURE__ */ new Set();
			this.Al.forEach((i) => {
				var e;
				null == (e = i.steps) || e.forEach((i) => {
					null != i && i.selector && t.add(i.selector);
				});
			}), this.xo.setElementSelectors(t, this);
		}
	}
	replace(t) {
		this.Al.clear(), this.Rl.clear(), this.register(t);
	}
	on(t, i) {
		null != i && 0 != t.length && (this.Rl.has(t) || this.Rl.has(i.event)) && this.Al.forEach((t) => {
			this.ql(i, t) && this.Ol.emit("actionCaptured", t.name);
		});
	}
	Bl(t) {
		this.onAction("actionCaptured", (i) => t(i));
	}
	ql(t, i) {
		if (null == (null == i ? void 0 : i.steps)) return !1;
		for (const e of i.steps) if (this.Pl(t, e)) return !0;
		return !1;
	}
	onAction(t, i) {
		return this.Ol.on(t, i);
	}
	Dl(t, i) {
		if (null == i ? void 0 : i.url) {
			var e;
			let r = null == t || null == (e = t.properties) ? void 0 : e.$current_url;
			if (!(null == t ? void 0 : t.properties) || !("$current_url" in t.properties)) try {
				var s, n;
				r = null == (s = this.xo) || null == (n = s.getActionUrl) ? void 0 : n.call(s);
			} catch (t) {
				return !1;
			}
			if (!r || "string" != typeof r) return !1;
			if (!Xc(r, i.url, i.url_matching || "contains")) return !1;
		}
		return !0;
	}
	Ll(t, i) {
		return !!this.zl(t, i) && !!this.Hl(t, i) && !!this.Ul(t, i);
	}
	zl(t, i) {
		var e;
		if (!(null == i ? void 0 : i.href)) return !0;
		const s = this.Wl(t);
		if (s.length > 0) return s.some((t) => Xc(t.href, i.href, i.href_matching || "exact"));
		const n = (null == t || null == (e = t.properties) ? void 0 : e.$elements_chain) || "";
		return !!n && Xc(function(t) {
			const i = t.match(/(?::|")href="(.*?)"/);
			return i ? i[1] : "";
		}(n), i.href, i.href_matching || "exact");
	}
	Hl(t, i) {
		var e;
		if (!(null == i ? void 0 : i.text)) return !0;
		const s = this.Wl(t);
		if (s.length > 0) return s.some((t) => Xc(t.text, i.text, i.text_matching || "exact") || Xc(t.$el_text, i.text, i.text_matching || "exact"));
		const n = (null == t || null == (e = t.properties) ? void 0 : e.$elements_chain) || "";
		return !!n && (r = function(t) {
			const i = [], e = /(?::|")text="(.*?)"/g;
			let s;
			for (; !A(s = e.exec(t));) i.includes(s[1]) || i.push(s[1]);
			return i;
		}(n), o = i.text, l = i.text_matching || "exact", r.some((t) => Xc(t, o, l)));
		var r, o, l;
	}
	Ul(t, i) {
		var e, s;
		if (!(null == i ? void 0 : i.selector)) return !0;
		const n = null == t || null == (e = t.properties) ? void 0 : e.$element_selectors;
		if (null == n ? void 0 : n.includes(i.selector)) return !0;
		const r = (null == t || null == (s = t.properties) ? void 0 : s.$elements_chain) || "";
		if (i.selector_regex && r) try {
			return new RegExp(i.selector_regex).test(r);
		} catch (t) {}
		return !1;
	}
	Wl(t) {
		var i;
		return null == (null == t || null == (i = t.properties) ? void 0 : i.$elements) ? [] : null == t ? void 0 : t.properties.$elements;
	}
	Nl(t, i) {
		return s = null == t ? void 0 : t.properties, (null != (e = null == i ? void 0 : i.properties) ? e : []).every(({ key: t, value: i, operator: e }) => {
			const n = null == s ? void 0 : s[t], r = null != n;
			if ("is_set" === e || "is_not_set" === e) return r === ("is_set" === e);
			const o = Array.isArray(i) ? i.map(String) : null == i ? [] : [String(i)];
			if ("gte" === e || "lte" === e) {
				const t = r ? parseFloat(String(n)) : NaN;
				return !isNaN(t) && o.some((i) => "gte" === e ? t >= parseFloat(i) : t <= parseFloat(i));
			}
			return tn({ [t]: {
				values: o,
				operator: e || "exact"
			} }, s);
		});
		var e, s;
	}
};
var td = class {
	constructor(t, i) {
		this.Vl = i, this.Gl = [], this.xo = t, this.Ql = /* @__PURE__ */ new Map(), this.Jl = /* @__PURE__ */ new Map(), this.Zl = /* @__PURE__ */ new Map();
	}
	Kl() {
		var t, i;
		this.Yl = null == (t = (i = this.xo).subscribeSession) ? void 0 : t.call(i, (t) => this.Xl(t));
	}
	ya(t) {
		return !1;
	}
	ba() {
		return null;
	}
	_a(t) {}
	wa() {}
	ka(t, i) {
		return !!t && tn(t.propertyFilters, null == i ? void 0 : i.properties);
	}
	Sa(t, i) {
		const e = /* @__PURE__ */ new Map();
		return t.forEach((t) => {
			var s;
			null == (s = t.conditions) || null == (s = s[i]) || null == (s = s.values) || s.forEach((i) => {
				if (null == i ? void 0 : i.name) {
					const s = e.get(i.name) || [];
					s.push(t.id), e.set(i.name, s);
				}
			});
		}), e;
	}
	xa(t, i, e) {
		const s = (e === Oa.Activation ? this.Ql : this.Jl).get(t);
		let n = [];
		return this.$a((t) => {
			n = t.filter((t) => null == s ? void 0 : s.includes(t.id));
		}), n.filter((s) => {
			var n;
			const r = null == (n = s.conditions) || null == (n = n[e]) || null == (n = n.values) ? void 0 : n.find((i) => i.name === t);
			return this.ka(r, i);
		});
	}
	register(t) {
		this.Ca(t, !1);
	}
	replace(t) {
		this.Ca(t, !0);
	}
	Ca(t, i) {
		O(this.xo.subscribeCapture) || (this.Ta(t, i), this.Ma(t, i));
	}
	Ma(t, i) {
		const e = t.filter((t) => {
			var i;
			return null == (i = t.conditions) || null == (i = i.actions) || null == (i = i.values) ? void 0 : i.length;
		});
		var s;
		if (i && this.Zl.clear(), 0 === e.length) return void (i && (null == (s = this.Ia) || s.replace([])));
		this.Ia || (this.Ia = new Zc(this.xo), this.Ia.init(), this.Ia.Bl((t) => this.onAction(t)));
		const n = [];
		e.forEach((t) => {
			var i;
			null == (i = t.conditions) || null == (i = i.actions) || i.values.forEach((i) => {
				if (n.push(i), i.name) {
					var e;
					const s = null !== (e = this.Zl.get(i.name)) && void 0 !== e ? e : [];
					s.includes(t.id) || s.push(t.id), this.Zl.set(i.name, s);
				}
			});
		}), i ? this.Ia.replace(n) : this.Ia.register(n);
	}
	Ea(t, i) {
		i.forEach((i, e) => {
			var s;
			const n = null !== (s = t.get(e)) && void 0 !== s ? s : [];
			i.forEach((t) => {
				n.includes(t) || n.push(t);
			}), t.set(e, n);
		});
	}
	Ta(t, i) {
		var e, s, n;
		const r = t.filter((t) => {
			var i, e;
			return (null == (i = t.conditions) ? void 0 : i.events) && (null == (e = t.conditions) || null == (e = e.events) || null == (e = e.values) ? void 0 : e.length) > 0;
		}), o = t.filter((t) => {
			var i, e;
			return (null == (i = t.conditions) ? void 0 : i.cancelEvents) && (null == (e = t.conditions) || null == (e = e.cancelEvents) || null == (e = e.values) ? void 0 : e.length) > 0;
		}), l = this.Sa(t, Oa.Activation), a = this.Sa(t, Oa.Cancellation);
		i ? (this.Ql = l, this.Jl = a) : (this.Ea(this.Ql, l), this.Ea(this.Jl, a)), (0 !== r.length || 0 !== o.length || t.some((t) => {
			var i;
			return null == (i = t.conditions) || null == (i = i.actions) || null == (i = i.values) ? void 0 : i.length;
		})) && (null !== (e = this.jl) && void 0 !== e || (this.jl = null == (s = (n = this.xo).subscribeCapture) ? void 0 : s.call(n, (t, i) => {
			this.onEvent(t, i);
		})));
	}
	onEvent(t, i) {
		var e;
		const s = this.Aa(), n = null == i || null == (e = i.properties) ? void 0 : e.$survey_id;
		if (n && this.getActivatedIds().includes(n)) {
			const e = this.Ra(t, n, i);
			if ("consume" === e) return s.info("event consumed activated item, removing it", {
				event: t,
				itemId: n
			}), void this.Oa([n]);
			if ("persist" === e) return s.info("shown item promoted to persisted activation", {
				event: t,
				itemId: n
			}), this.Pa(n), void this.Fa([n]);
		}
		if (this.Jl.has(t)) {
			const e = this.xa(t, i, Oa.Cancellation);
			e.length > 0 && (s.info("cancel event matched, cancelling items", {
				event: t,
				itemsToCancel: e.map((t) => t.id)
			}), this.Oa(e.map((t) => t.id)), e.forEach((t) => this.Da(t.id)));
		}
		if (!this.Ql.has(t)) return;
		s.info("event name matched", {
			event: t,
			eventPayload: i,
			items: this.Ql.get(t)
		});
		const r = this.xa(t, i, Oa.Activation);
		this.La(r.map((t) => t.id));
	}
	onAction(t) {
		this.Zl.has(t) && this.La(this.Zl.get(t) || []);
	}
	La(t) {
		if (0 === t.length) return;
		const i = !!this.xo.getSessionId(), e = [];
		for (const s of t) i && this.ya(s) ? this.Pa(s) && this.Na(s) : e.push(s);
		e.length > 0 && (this.Gl = [.../* @__PURE__ */ new Set([...this.Gl, ...e])]), this.Aa().info("updating activated items", { activatedItems: this.getActivatedIds() }), this.ja();
	}
	Pa(t) {
		this.Gl = this.Gl.filter((i) => i !== t);
		const i = this.qa();
		return !i.includes(t) && (this.Ba([...i, t]), this.za(), !0);
	}
	Oa(t) {
		const i = new Set(t);
		this.Gl = this.Gl.filter((t) => !i.has(t));
		const e = this.Ha(), s = e.filter((t) => !i.has(t));
		s.length !== e.length && (this.Ba(s), 0 === s.length && this.Ua()), this.Fa(t), this.ja();
	}
	ja() {
		try {
			var t;
			null == (t = this.Vl) || t.call(this);
		} catch (t) {
			this.Aa().error("Error while handling activated items change", t);
		}
	}
	Wa() {
		const t = this.ba();
		if (!t) return {};
		const i = this.xo.getProperty(t);
		return i && "object" == typeof i ? i : {};
	}
	Na(t) {
		if (!this.ba()) return;
		const i = this.Wa();
		this._a(Ci(Ci({}, i), {}, { [t]: Date.now() }));
	}
	Fa(t) {
		if (!this.ba()) return;
		const i = this.Wa(), e = {};
		let s = !1;
		for (const [n, r] of Object.entries(i)) t.includes(n) ? s = !0 : e[n] = r;
		s && (C(e) ? this.wa() : this._a(e));
	}
	Va() {
		this.ba() && this.wa();
	}
	getActivationTimestamp(t) {
		if (!this.qa().includes(t)) return;
		const i = this.Wa()[t];
		return M(i) ? i : void 0;
	}
	Ha() {
		const t = this.Ga();
		return this.xo.getProperty(t) || [];
	}
	qa() {
		const t = this.Ha();
		if (0 === t.length) return [];
		const i = this.xo.getProperty(this.Qa()), e = this.xo.getSessionId();
		return e && i === e ? t : [];
	}
	za() {
		const t = this.xo.getSessionId();
		t && this.Ja(t);
	}
	Ua() {
		this.Za();
	}
	Xl(t) {
		const i = this.xo.getProperty(this.Qa());
		if (i && i !== t) {
			const t = this.Ha(), i = this.Wa();
			t.length > 0 && (this.Ba([]), t.filter((t) => M(i[t])).forEach((t) => this.Da(t))), this.Ua(), this.Va(), t.length > 0 && this.ja();
		}
	}
	getActivatedIds() {
		return [.../* @__PURE__ */ new Set([...this.qa(), ...this.Gl])].filter((t) => !this.Ka(t));
	}
	dispose() {
		var t, i, e;
		null == (t = this.Yl) || t.call(this), this.Yl = void 0, null == (i = this.jl) || i.call(this), this.jl = void 0, null == (e = this.Ia) || e.dispose(), this.Ia = void 0;
	}
	reset() {
		this.Gl = [], this.Ha().length > 0 && this.Ba([]), this.Ua(), this.Va(), this.ja();
	}
	getEventToItemsMap() {
		return this.Ql;
	}
	Ya() {
		return this.Ia;
	}
};
var id = class extends td {
	constructor(t, i, e, s) {
		var n;
		super({
			subscribeCapture(i) {
				const e = t.onEvent((t) => i(t.event, t));
				return () => e.dispose();
			},
			subscribeSession(i) {
				const e = t.onSession(i);
				return () => e.dispose();
			},
			getSessionId() {
				var i;
				return null == (i = t.session) ? void 0 : i.sessionId;
			},
			getProperty: (i) => t.kv.get(i),
			getActionUrl: null == e ? void 0 : e.getActionUrl,
			setElementSelectors: null !== (n = null == e ? void 0 : e.setElementSelectors) && void 0 !== n ? n : (i, e) => {
				var s;
				return null == (s = t.getExtension("autocapture")) ? void 0 : s.setElementSelectors(i, e);
			}
		}, s), this.Xa = t, this.tu = i, this.Kl();
	}
	Ga() {
		return Pn;
	}
	Qa() {
		return Cn;
	}
	ba() {
		return On;
	}
	_a(t) {
		this.Xa.kv.set({ [On]: t });
	}
	wa() {
		this.Xa.kv.remove(On);
	}
	ya(t) {
		var i;
		let e;
		this.$a((i) => {
			e = i.find((i) => i.id === t);
		});
		const s = null == e || null == (i = e.appearance) ? void 0 : i.surveyPopupDelaySeconds;
		return M(s) && s > 0;
	}
	eu() {
		return Na.SHOWN;
	}
	$a(t) {
		this.tu.getSurveys(t);
	}
	Da(t) {
		this.tu.cancelPendingSurvey(t);
	}
	Aa() {
		return _u;
	}
	Ba(t) {
		this.Xa.kv.set({ [Pn]: t });
	}
	Ja(t) {
		this.Xa.kv.set({ [Cn]: t });
	}
	Za() {
		this.Xa.kv.remove(Cn);
	}
	Ka() {
		return !1;
	}
	Ra(t, i, e) {
		var s;
		if (t === Na.SENT && !1 === (null == e || null == (s = e.properties) ? void 0 : s.$survey_completed)) return "ignore";
		let n;
		return this.$a((t) => {
			n = t.find((t) => t.id === i);
		}), !n || function(t) {
			var i;
			return Ds(t) && !!(null == (i = t.conditions) || null == (i = i.events) ? void 0 : i.repeatedActivation) || "always" === t.schedule;
		}(n) ? t === Na.SHOWN ? "consume" : "ignore" : t === Na.SHOWN ? "persist" : t === Na.DISMISSED || t === Na.SENT ? "consume" : "ignore";
	}
	getSurveys() {
		return this.getActivatedIds();
	}
	getEventToSurveys() {
		return this.getEventToItemsMap();
	}
};
var ed = "SDK is not enabled or survey functionality is not yet loaded";
var sd = "Disabled. Not loading surveys.";
var nd = class {
	constructor(t) {
		this.iu = t, this.name = "surveys", this._surveyEventReceiver = null, this._surveyManager = null, this.nu = !1, this.su = !1, this.ru = [], this.ou = [], this.lu = null, this.au = null, this.mo = !1, this.uu = /* @__PURE__ */ new Set(), this.onRemoteConfig = (t) => {
			if (this.mo) return;
			if (this.Y.disableSurveys) return;
			if (!t.ok) return this.su = !0, this.cu({
				isLoaded: !1,
				error: "Remote config unavailable. Not loading surveys."
			}), _u.warn("Remote config unavailable. Not loading surveys.");
			const i = t.config.surveys;
			if (A(i)) return _u.warn("Flags not loaded yet. Not loading surveys.");
			this.hu = D(i) ? i : i.length > 0, _u.info(`flags response received, isSurveysEnabled: ${this.hu}`), this.loadIfEnabled();
		}, this.cu = (t) => {
			this.ou.slice().forEach((i) => this.du(i, t));
		};
	}
	setup(t) {
		if (!this.mo) return this.fu = t, Fc(t.kv.initialize(), () => {
			if (this.fu !== t || this.mo) return;
			this.fu = void 0, this.Xa = t;
			const i = t.onRemoteConfig(this.onRemoteConfig);
			this.mo ? i.dispose() : (this.vu = i, this.loadIfEnabled());
		});
	}
	dispose() {
		var t, i, e, s, n;
		this.mo || (this.mo = !0, this.fu = void 0, this.Xa = void 0, null == (t = this.vu) || t.dispose(), this.vu = void 0, null == (i = this._surveyEventReceiver) || i.dispose(), this._surveyEventReceiver = null, null == (e = this._surveyManager) || null == (s = e.dispose) || s.call(e), this._surveyManager = null, this.ru = [], this.ou.forEach((t) => {
			t.active = !1;
		}), this.ou = [], null == (n = this.pu) || n.call(this), this.pu = void 0, this.lu = null, this.uu.forEach((t) => clearTimeout(t)), this.uu.clear());
	}
	get Y() {
		return this.iu.get();
	}
	getRenderContext() {
		if (!this.Xa) return;
		const t = this;
		return {
			client: this.Xa,
			get config() {
				return t.Y;
			},
			surveys: t
		};
	}
	initialize() {
		this.loadIfEnabled();
	}
	reset() {
		var t, i;
		null == (t = this._surveyManager) || null == (i = t.clearInMemoryInProgressSurveyState) || i.call(t);
		try {
			var e;
			null == (e = this._surveyEventReceiver) || e.reset(), localStorage.removeItem("lastSeenSurveyDate");
			const t = [];
			for (let i = 0; i < localStorage.length; i++) {
				const e = localStorage.key(i);
				(null != e && e.startsWith("seenSurvey_") || null != e && e.startsWith("inProgressSurvey_")) && t.push(e);
			}
			t.forEach((t) => localStorage.removeItem(t));
		} catch (t) {}
		this.cu();
	}
	loadIfEnabled() {
		if (this.mo || !this.Xa) return;
		const t = this.Y;
		if (this._surveyManager) return;
		if (this.nu) return void _u.info("Already initializing surveys, skipping...");
		if (t.disableSurveys) return void _u.info(sd);
		if (t.cookielessMode && this.Xa.isOptedOut) return void _u.info("Not loading surveys in cookieless mode without consent.");
		const i = this.iu.getExtensions();
		if (!i) return void this.gu("PostHog Extensions not found.");
		if (O(this.hu) && !t.advancedEnableSurveys) return;
		const e = this.hu || t.advancedEnableSurveys;
		this.nu = !0, this.su = !1;
		try {
			const t = i.generateSurveys;
			if (t) return this.mu(t, e), void (this.nu = !1);
			const s = i.loadExternalDependency;
			if (!s) return this.gu(Tn), void (this.nu = !1);
			s((t) => {
				try {
					if (this.mo) return;
					const i = this.iu.getExtensions();
					t || !(null == i ? void 0 : i.generateSurveys) ? this.gu("Could not load surveys script", t) : this.mu(i.generateSurveys, e);
				} finally {
					this.nu = !1;
				}
			});
		} catch (t) {
			throw this.nu = !1, this.gu("Error initializing surveys", t), t;
		}
	}
	mu(t, i) {
		var e;
		if (this.mo) return;
		this._surveyManager = t(i), this._surveyEventReceiver = this.yu(this.Xa, this.cu);
		const s = null == (e = this.Xa) ? void 0 : e.kv.get(kn);
		s && this.bu(s), _u.info("Surveys loaded successfully"), this._u(), this.cu(), this.wu({ isLoaded: !0 });
	}
	yu(t, i) {
		return new id(t, this, void 0, i);
	}
	gu(t, i) {
		this.su = !0, _u.error(t, i), this.cu({
			isLoaded: !1,
			error: t
		}), this.wu({
			isLoaded: !1,
			error: t
		});
	}
	onSurveysLoaded(t) {
		return this.ru.push(t), this._surveyManager && this.wu({ isLoaded: !0 }), () => {
			this.ru = this.ru.filter((i) => i !== t);
		};
	}
	getSurveys(t, i = !1) {
		if (this.mo) return;
		const e = this.Xa;
		if (!e) return t([], {
			isLoaded: !1,
			error: ed
		});
		if (this.Y.disableSurveys) return _u.info(sd), t([]);
		const s = e.kv.get(kn);
		if (s && !i) return t(s, { isLoaded: !0 }), void (this.ku() && this.getSurveys(() => {}, !0));
		if (this.lu) return void this.lu.then(({ surveys: i, context: e }) => {
			this.mo || t(i, e);
		}).catch((t) => _u.error("Error in survey callback", t));
		const n = e.sendRequest("/api/surveys/", {
			method: "GET",
			query: { token: e.projectToken },
			sentAt: "query",
			timeoutMs: this.Y.requestTimeoutMs
		}).then((t) => {
			try {
				return this.Su(e, t);
			} catch (t) {
				return _u.error("Error processing surveys response", t), this.Su(e, {
					statusCode: 0,
					error: t
				});
			}
		}, (t) => this.Su(e, {
			statusCode: 0,
			error: t
		}));
		this.lu = n;
		const r = () => {
			this.lu === n && (this.lu = null);
		};
		n.then((i) => {
			r(), this.mo || (this.cu(i.context), t(i.surveys, i.context));
		}, r).catch((t) => _u.error("Error in survey callback", t));
	}
	Su(t, i) {
		if (this.mo) return {
			surveys: [],
			context: {
				isLoaded: !1,
				error: ed
			}
		};
		const e = i.statusCode;
		if (200 !== e || !i.json) {
			const t = `Surveys API could not be loaded, status: ${e}`;
			return 0 !== e ? _u.error(t) : i.error || _u.warn(t), this.au = Date.now(), {
				surveys: [],
				context: {
					isLoaded: !1,
					error: t
				}
			};
		}
		this.au = null;
		const s = i.json.surveys || [];
		return t.kv.set({
			[kn]: s,
			[xn]: Date.now()
		}), this.bu(s), {
			surveys: s,
			context: { isLoaded: !0 }
		};
	}
	bu(t) {
		const i = t.filter((t) => function(t) {
			return !(!t.start_date || t.end_date);
		}(t) && (Ds(t) || function(t) {
			var i;
			return !!(null == (i = t.conditions) || null == (i = i.actions) || null == (i = i.values) ? void 0 : i.length);
		}(t)));
		this.xu(i);
	}
	xu(t) {
		var i;
		null == (i = this._surveyEventReceiver) || i.replace(t);
	}
	ku() {
		return this.$u() && !this.lu && !this.Cu();
	}
	$u() {
		var t;
		const i = null == (t = this.Xa) ? void 0 : t.kv.get(xn);
		return M(i) && Date.now() - i > 3e5;
	}
	Cu() {
		return M(this.au) && 3e5 > Date.now() - this.au;
	}
	markSurveyAsSeen(t, i) {
		var e;
		gu({
			id: t,
			current_iteration: null !== (e = null == i ? void 0 : i.iteration) && void 0 !== e ? e : null
		});
		try {
			localStorage.setItem("lastSeenSurveyDate", (/* @__PURE__ */ new Date()).toISOString());
		} catch (t) {}
		this.cu();
	}
	wu(t) {
		for (const i of this.ru) {
			if (this.mo) return;
			try {
				t.isLoaded ? this.getSurveys(i) : i([], t);
			} catch (t) {
				_u.error("Error in survey callback", t);
			}
		}
	}
	getActiveMatchingSurveys(t, i = !1) {
		if (!A(this._surveyManager)) return this._surveyManager.getActiveMatchingSurveys(t, i);
		_u.warn("init was not called");
	}
	onActiveMatchingSurveysChanged(t) {
		var i;
		if (this.mo) return () => {};
		const e = {
			callback: t,
			active: !0,
			revision: 0
		};
		this.ou.push(e), this._u();
		const s = null == (i = this.Xa) ? void 0 : i.kv.get(kn);
		return this.Y.disableSurveys || !this._surveyManager && this.su && !this.nu || !s && !A(this.au) && !this.lu ? this.du(e, { isLoaded: !1 }) : this._surveyManager && this.du(e), () => {
			var t;
			e.active = !1, this.ou = this.ou.filter((t) => t !== e), 0 === this.ou.length && (null == (t = this.pu) || t.call(this), this.pu = void 0);
		};
	}
	_u() {
		var t, i, e;
		this._surveyManager && this.ou.length > 0 && (null !== (t = this.pu) && void 0 !== t || (this.pu = null == (i = (e = this.iu).onMatchingConditionsChanged) ? void 0 : i.call(e, this.cu)));
	}
	du(t, i) {
		if (this.mo || !t.active) return;
		const e = ++t.revision, s = (s) => {
			if (!this.mo && t.active && e === t.revision) try {
				const e = null != i ? i : { isLoaded: !0 }, n = JSON.stringify([s, e]);
				if (n === t.lastResult) return;
				t.lastResult = n, t.callback(s, e);
			} catch (t) {
				_u.error("Error in active matching surveys callback", t);
			}
		};
		try {
			i && !i.isLoaded ? s([]) : this.getActiveMatchingSurveys(s);
		} catch (t) {
			_u.error("Error in active matching surveys callback", t);
		}
	}
	Tu(t) {
		let i = null;
		return this.getSurveys((e) => {
			var s;
			i = null !== (s = e.find((i) => i.id === t)) && void 0 !== s ? s : null;
		}), i;
	}
	Mu(t) {
		if (A(this._surveyManager)) return {
			eligible: !1,
			reason: ed
		};
		const i = "string" == typeof t ? this.Tu(t) : t;
		return i ? this._surveyManager.checkSurveyEligibility(i) : {
			eligible: !1,
			reason: "Survey not found"
		};
	}
	Iu(t) {
		var i;
		if (!(null == (i = this.Xa) ? void 0 : i.canCapture)) return {
			eligible: !1,
			reason: "PostHog is not capturing, so a survey response cannot be recorded"
		};
		if (A(this._surveyManager)) return {
			eligible: !1,
			reason: ed
		};
		const e = "string" == typeof t ? this.Tu(t) : t;
		return e ? this._surveyManager.checkSurveyRenderability(e) : {
			eligible: !1,
			reason: "Survey not found"
		};
	}
	canRenderSurvey(t) {
		if (A(this._surveyManager)) return _u.warn("init was not called"), {
			visible: !1,
			disabledReason: ed
		};
		const i = this.Iu(t);
		return {
			visible: i.eligible,
			disabledReason: i.reason
		};
	}
	canRenderSurveyAsync(t, i) {
		return A(this._surveyManager) ? (_u.warn("init was not called"), Promise.resolve({
			visible: !1,
			disabledReason: ed
		})) : new Promise((e) => {
			this.getSurveys((i) => {
				var s;
				const n = null !== (s = i.find((i) => i.id === t)) && void 0 !== s ? s : null;
				if (n) {
					const t = this.Iu(n);
					e({
						visible: t.eligible,
						disabledReason: t.reason
					});
				} else e({
					visible: !1,
					disabledReason: "Survey not found"
				});
			}, i);
		});
	}
	renderSurvey(t, i, e) {
		var s, n, r;
		if (!(null == (s = this.Xa) ? void 0 : s.canCapture)) return;
		if (A(this._surveyManager)) return void _u.warn("init was not called");
		const o = "string" == typeof t ? this.Tu(t) : t;
		if (!(null == o ? void 0 : o.id)) return void _u.warn("Survey not found");
		if (!mu.includes(o.type)) return void _u.warn(`Surveys of type ${o.type} cannot be rendered in the app`);
		const l = null == (n = typeof document > "u" ? void 0 : document) ? void 0 : n.querySelector(i);
		if (l) {
			if (null == (r = o.appearance) ? void 0 : r.surveyPopupDelaySeconds) {
				_u.info(`Rendering survey ${o.id} with delay of ${o.appearance.surveyPopupDelaySeconds} seconds`);
				const t = setTimeout(() => {
					var i, s, n;
					this.uu.delete(t), !this.mo && null != (i = this.Xa) && i.canCapture && (_u.info(`Rendering survey ${o.id} with delay of ${null == (s = o.appearance) ? void 0 : s.surveyPopupDelaySeconds} seconds`), null == (n = this._surveyManager) || n.renderSurvey(o, l, e), _u.info(`Survey ${o.id} rendered`));
				}, 1e3 * o.appearance.surveyPopupDelaySeconds);
				this.uu.add(t);
				return;
			}
			this._surveyManager.renderSurvey(o, l, e);
		} else _u.warn("Survey element not found");
	}
	displaySurvey(t, i) {
		var e, s;
		if (!(null == (e = this.Xa) ? void 0 : e.canCapture)) return;
		if (A(this._surveyManager)) return void _u.warn("init was not called");
		const n = this.Tu(t);
		if (!n) return void _u.warn("Survey not found");
		let r = n;
		if (null != (s = n.appearance) && s.surveyPopupDelaySeconds && i.ignoreDelay && (r = Ci(Ci({}, n), {}, { appearance: Ci(Ci({}, n.appearance), {}, { surveyPopupDelaySeconds: 0 }) })), i.displayType !== Ba.Popover && i.initialResponses && _u.warn("initialResponses is only supported for popover surveys. prefill will not be applied."), !1 === i.ignoreConditions) {
			const t = this.Mu(n);
			if (!t.eligible) return void _u.warn("Survey is not eligible to be displayed: ", t.reason);
		}
		i.displayType !== Ba.Inline ? this._surveyManager.handlePopoverSurvey(r, i) : this.renderSurvey(r, i.selector, i.properties);
	}
	cancelPendingSurvey(t) {
		A(this._surveyManager) ? _u.warn("init was not called") : this._surveyManager.cancelSurvey(t);
	}
	handlePageUnload() {
		var t, i;
		null == (t = this._surveyManager) || null == (i = t.handlePageUnload) || i.call(t);
	}
};
var rd = class {
	constructor(t) {
		this._instance = t;
	}
	get() {
		var t, i, e, s;
		const n = null == (t = this._instance) ? void 0 : t.config;
		return {
			disableSurveys: !!(null == n ? void 0 : n.disable_surveys),
			cookielessMode: !!(null == n ? void 0 : n.cookieless_mode),
			advancedEnableSurveys: !!(null == n ? void 0 : n.advanced_enable_surveys),
			requestTimeoutMs: null !== (i = null == n ? void 0 : n.surveys_request_timeout_ms) && void 0 !== i ? i : 1e4,
			prefillFromUrl: !!(null == n || null == (e = n.surveys) ? void 0 : e.prefillFromUrl),
			automaticDisplay: !(null == n ? void 0 : n.disable_surveys_automatic_display),
			featureFlagEvaluation: !(null == n ? void 0 : n.advanced_disable_feature_flags),
			overrideLanguage: null == n ? void 0 : n.override_display_language,
			prepareStylesheet: null == n ? void 0 : n.prepare_external_dependency_stylesheet,
			get_current_url: null == n ? void 0 : n.get_current_url,
			uiHost: null == (s = this._instance) || null == (s = s.requestRouter) ? void 0 : s.endpointFor("ui", "")
		};
	}
	getExtensions() {
		const t = null == c ? void 0 : c.__PosthogExtensions__;
		if (!t || !this._instance) return;
		const i = this._instance, { generateSurveys: e } = t, s = rs(i);
		return {
			generateSurveys: e ? (t) => e(i, t) : void 0,
			loadExternalDependency: s ? (t) => s(i, "surveys", t) : void 0
		};
	}
	onMatchingConditionsChanged(i) {
		var e, s;
		const n = null == (e = this._instance) ? void 0 : e._addCaptureHook((t) => {
			"$pageview" !== t && t !== Na.SHOWN && t !== Na.DISMISSED && t !== Na.SENT || i();
		}), r = () => i();
		kr(t, "PHSurveyShown", r);
		let o = !1;
		const l = null == (s = this._instance) ? void 0 : s.onFeatureFlags(() => {
			o && i();
		});
		return o = !0, () => {
			o = !1, n?.(), l?.(), t?.removeEventListener("PHSurveyShown", r);
		};
	}
};
var od = (() => (null == t ? void 0 : t.location) ? ta(t.location.hash, "__posthog") || ta(location.hash, "state") : null)();
var ld = is("[Toolbar]");
var ad = is("[FeatureFlags]");
var hd = is("[FeatureFlags]", { debugEnabled: !0 });
var ud = "\" failed. Feature flags didn't load in time.";
var cd = [502, 504];
var dd = [
	"click",
	"keydown",
	"wheel",
	"touchstart",
	"pointerdown"
];
var vd = "connection_error";
var fd = (t, i) => {
	const e = Object.keys(i || {}).filter((t) => {
		var e;
		return null == i || null == (e = i[t]) ? void 0 : e.failed;
	});
	if (!e.length) return t || {};
	const s = Ci({}, t);
	return e.forEach((t) => delete s[t]), s;
};
var pd = (t, i) => {
	const e = Ci({}, t);
	return i.forEach((t) => {
		var i;
		null != (i = e[t]) && i.failed && delete e[t];
	}), e;
};
var _d = (t, i) => !!(null == i ? void 0 : i.partialResponse) || !!t.errorsWhileComputingFlags;
var gd = (t) => {
	const i = {};
	for (let e = 0; t.length > e; e++) i[t[e]] = !0;
	return i;
};
var md = (t) => {
	const i = {};
	for (const [e, s] of yr(t || {})) s && (i[e] = s);
	return i;
};
var yd = (t, i) => {
	const e = t.flags;
	if (e) {
		const i = Object.fromEntries(Object.keys(e).filter((t) => !e[t].failed).map((t) => {
			var i;
			return [t, null !== (i = e[t].variant) && void 0 !== i ? i : e[t].enabled];
		})), s = Object.fromEntries(Object.keys(e).filter((t) => !e[t].failed && e[t].enabled).filter((t) => {
			var i;
			return !O(null == (i = e[t].metadata) ? void 0 : i.payload);
		}).map((t) => {
			var i;
			return [t, null == (i = e[t].metadata) ? void 0 : i.payload];
		}));
		return Ci(Ci({}, t), {}, {
			featureFlags: i,
			featureFlagPayloads: s
		});
	}
	return t.featureFlags && i.warn("Using an older version of the feature flags endpoint. Please upgrade your PostHog server to the latest version"), t;
};
var bd = { version: 2 };
var wd = (t, i) => t.distinctId === i.distinctId && t.sessionId === i.sessionId && ((t, i) => {
	const e = Object.keys(t);
	return e.length === Object.keys(i).length && e.every((e) => t[e] === i[e]);
})(t.groups, i.groups);
var $d = class {
	constructor(t) {
		this.name = "featureFlags", this.Nv = !1, this.featureFlagEventHandlers = [], this.$ = ad, this.jv = {}, this.qv = {}, this.Bv = [], this.zv = /* @__PURE__ */ new Set(), this.Hv = /* @__PURE__ */ new Set(), this.Uv = !1, this.Wv = !1, this.Vv = 0, this.Gv = !1, this.Qv = !1, this.Jv = !1, this.Zv = /* @__PURE__ */ new Map(), this.Kv = !1, this.Yv = !1, this.Xv = !1, this.tp = 0, this.ep = !1, this.np = !1, this.sp = /* @__PURE__ */ new WeakMap(), this.rp = /* @__PURE__ */ new Map(), this.Mi = () => {
			const t = this.op();
			this.tp = 0, t && this.reloadFeatureFlags();
		}, this.lp = () => {
			var t, i;
			const e = this.ap, s = null !== (t = this.up) && void 0 !== t ? t : e;
			O(e) || O(s) || this.Y.remoteRequestsDisabled || !this.cp || "hidden" === this.cp.visibilityState || Date.now() - (null !== (i = this.hp) && void 0 !== i ? i : 0) < s || (this.up = this.ep || !this.Y.idleRefreshBackoff ? e : Math.min(2 * s, 36e5), this.ep = !1, this.reloadFeatureFlags(), this.dp());
		}, this.fp = () => {
			this.ep && this.up === this.ap || this.vp();
		}, this.Ci = () => {
			var t;
			"visible" === (null == (t = this.cp) ? void 0 : t.visibilityState) && this.vp();
		}, this.iu = t;
	}
	get pp() {
		return bd;
	}
	get gp() {}
	mp() {
		this.yp(), this.Xa && this.bp();
	}
	setup(t) {
		try {
			this._p = typeof window > "u" ? void 0 : window, this.cp = typeof document > "u" ? void 0 : document;
		} catch (t) {
			this._p = void 0, this.cp = void 0;
		}
		return this.fu = t, this.$ = t.logger.createLogger("[FeatureFlags]"), Fc(t.kv.initialize(), () => {
			this.fu === t && (this.fu = void 0, this.Xa = t, this.wp(t));
		});
	}
	wp(t) {
		var i;
		if (this.Xa === t) return this._p && kr(this._p, "online", this.Mi), this.bp(), this.kp = t.registerDynamicEventProperties(() => this.Sp() ? this.jv : this.qv), this.xp = null == (i = this.gp) ? void 0 : i.onCrossTabFeatureFlagChange(() => {
			this.$p(), this.yp(), this.Cp(), this.Tp();
		}), this.Cp(), this.initialize();
	}
	vp() {
		this.ep = !0, this.up = this.ap, this.lp();
	}
	bp() {
		var t;
		const i = this.Y.refreshIntervalMs, e = !this.Y.remoteRequestsDisabled && this.cp && !O(i) && i > 0 ? i : void 0;
		this.Y.idleRefreshBackoff || (this.up = e), e !== this.ap && (this.Mp(), O(e) || (this.ap = e, this.up = e, this.dp(), null != (t = this.cp) && t.addEventListener && (kr(this.cp, ws, this.Ci), _r(dd, (t) => {
			kr(this.cp, t, this.fp, { capture: !0 });
		}))));
	}
	dp() {
		O(this.ap) || (O(this.Ip) || clearInterval(this.Ip), this.hp = Date.now(), this.Ip = setInterval(this.lp, this.ap));
	}
	Mp() {
		var t, i;
		O(this.Ip) || (clearInterval(this.Ip), this.Ip = void 0, null == (t = this.cp) || null == (i = t.removeEventListener) || i.call(t, "visibilitychange", this.Ci), _r(dd, (t) => {
			var i, e;
			null == (i = this.cp) || null == (e = i.removeEventListener) || e.call(i, t, this.fp, { capture: !0 });
		})), this.ap = void 0, this.up = void 0, this.ep = !1, this.hp = void 0;
	}
	destroy() {
		this.Ep();
	}
	dispose() {
		this.Ep();
	}
	Ep() {
		var t, i, e;
		this.Mp(), this.Vv++, this.Qv = !1, this.fu = void 0, this.Ap(this.zv, "cancelled"), this.Ap(this.Hv, "cancelled"), this.Xa && (this.Rp(), null == (t = this.kp) || t.dispose(), this.kp = void 0, null == (i = this.xp) || i.call(this), this.xp = void 0, this.Bv = [], null == (e = this._p) || e.removeEventListener("online", this.Mi), this.Xa = void 0);
	}
	get Y() {
		return this.iu.get();
	}
	Op(t) {
		var i;
		return this.Pp && t in this.Pp ? this.Pp[t] : null == (i = this.Xa) ? void 0 : i.kv.get(t);
	}
	$p() {
		return !!this.Pp && (this.Pp = void 0, !0);
	}
	Fp() {
		var t;
		return !O(null == (t = this.Xa) ? void 0 : t.kv.get("$enabled_feature_flags")) && this.$p();
	}
	Te(t) {
		this.Dp(() => {
			var i;
			return null == (i = this.Xa) ? void 0 : i.kv.set(t);
		});
	}
	Lp(t, i, e) {
		if (!this.gp || !t.$enabled_feature_flags) return;
		const s = this.Op("$enabled_feature_flags") || {}, n = t.$enabled_feature_flags || {}, r = i.flags || i.featureFlags, o = i.flags ? Object.entries(i.flags).filter(([, t]) => !(null == t ? void 0 : t.failed)).map(([t]) => t) : [], l = !!i.errorsWhileComputingFlags && !!i.flags, a = l || e && i.flags ? o : e && !x(r) ? Object.keys(r || {}) : Array.from(/* @__PURE__ */ new Set([...Object.keys(s), ...Object.keys(n)])), h = this.Op("$feature_flag_payloads") || {}, u = t.$feature_flag_payloads || {}, c = l || e ? a : Array.from(/* @__PURE__ */ new Set([...Object.keys(h), ...Object.keys(u)])), d = !l && !e, v = !!d || a, f = !!d || c, p = {
			[ls]: v,
			[vs]: v,
			[ms]: f
		};
		t.$feature_flag_details && (p[as] = v);
		for (const i of [
			cs,
			us,
			ds
		]) O(t[i]) || (p[i] = !0);
		this.gp.markCrossTabFeatureFlagChanges(p);
	}
	Ae(t) {
		this.Dp(() => {
			var i;
			return null == (i = this.Xa) ? void 0 : i.kv.remove(t);
		});
	}
	Dp(t) {
		try {
			t();
		} catch (t) {
			this.$.error("Failed to update feature flag persistence", t);
		}
	}
	Cp() {
		const t = {}, i = this.Op(as);
		for (const i of [cs, ys]) {
			const e = this.Op(i);
			O(e) || (t[i] = e);
		}
		const e = this.Op(ls);
		e && (t[ls] = e.filter((t) => {
			var e;
			return !(null == i || null == (e = i[t]) ? void 0 : e.failed);
		}));
		const s = this.Op(ms);
		s && (t[ms] = fd(s, i)), this.jv = t;
		const n = Ci({}, t), r = fd(this.Op(vs), i);
		if (r) for (const [t, i] of Object.entries(r)) n[`$feature/${t}`] = i;
		this.qv = n;
	}
	Sp() {
		const t = this.Y.cacheTtlMs;
		if (!t || 0 >= t) return !1;
		const i = this.Op(us);
		return "number" != typeof i || Date.now() - i > t;
	}
	yp() {
		this.Sp() || (this.Xv = !1);
	}
	Np() {
		return this.Sp() ? (this.Xv || this.Wv || this.Jv || (this.Xv = !0, this.$.warn("Feature flag cache is stale, triggering refresh..."), this.reloadFeatureFlags()), !0) : (this.Xv = !1, !1);
	}
	jp() {
		const t = this.Y.evaluationContexts;
		return (null == t ? void 0 : t.length) ? t.filter((t) => {
			const i = t && "string" == typeof t && t.trim().length > 0;
			return i || this.$.error("Invalid evaluation context found:", t, "Expected non-empty string"), i;
		}) : [];
	}
	qp() {
		const t = this.Y.flagKeys;
		if (!O(t)) return t.filter((t) => {
			const i = t && "string" == typeof t && t.trim().length > 0;
			return i || this.$.error("Invalid flag key found:", t, "Expected non-empty string"), i;
		});
	}
	initialize() {
		var t, i;
		const e = this.Y, s = null !== (t = null == (i = e.bootstrap) ? void 0 : i.featureFlags) && void 0 !== t ? t : {};
		if (Object.keys(s).length) {
			var n, r;
			const t = null !== (n = null == (r = e.bootstrap) ? void 0 : r.featureFlagPayloads) && void 0 !== n ? n : {}, i = Object.keys(s).filter((t) => !O(s[t])).reduce((t, i) => (t[i] = s[i], t), {}), o = Object.keys(t).filter((t) => i[t]).reduce((i, s) => (i[s] = e.encodeBootstrapPayloads ? JSON.stringify(t[s]) : t[s], i), {});
			return this.Bp({
				featureFlags: i,
				featureFlagPayloads: o
			}, void 0, { persist: !1 });
		}
	}
	updateFlags(t, i, e) {
		const s = (null == e ? void 0 : e.merge) ? fd(this.Op(vs), this.Op(as)) : {}, n = (null == e ? void 0 : e.merge) ? fd(this.Op(ms), this.Op(as)) : {}, r = Ci(Ci({}, s), t), o = Ci(Ci({}, n), i), l = {};
		for (const [t, i] of Object.entries(r)) l[t] = {
			key: t,
			enabled: $e(i),
			variant: Se(i),
			reason: void 0,
			metadata: O(null == o ? void 0 : o[t]) ? void 0 : {
				id: 0,
				version: void 0,
				description: void 0,
				payload: o[t]
			}
		};
		this.Bp({ flags: l });
	}
	get hasLoadedFlags() {
		return this.Uv;
	}
	getFlags() {
		return Object.keys(this.getFlagVariants());
	}
	getFlagsWithDetails() {
		const t = this.zp(), i = this.pp.publicDetail;
		return i ? Object.fromEntries(Object.entries(t).map(([t, e]) => [t, i(e)])) : t;
	}
	zp() {
		const t = this.Op(as), i = this.Op(ys), e = this.Op(bs);
		if (!e && !i) return t || {};
		const s = mr({}, t || {}), n = [.../* @__PURE__ */ new Set([...Object.keys(e || {}), ...Object.keys(i || {})])];
		for (const t of n) {
			var r, o;
			const n = s[t], l = null == i ? void 0 : i[t], a = O(l) ? null !== (r = null == n ? void 0 : n.enabled) && void 0 !== r && r : !!l, h = O(l) ? null == n ? void 0 : n.variant : "string" == typeof l ? l : void 0, u = null == e ? void 0 : e[t], c = Ci(Ci({}, n), {}, {
				enabled: a,
				variant: a ? null != h ? h : null == n ? void 0 : n.variant : void 0
			});
			a !== (null == n ? void 0 : n.enabled) && (c.original_enabled = null == n ? void 0 : n.enabled), h !== (null == n ? void 0 : n.variant) && (c.original_variant = null == n ? void 0 : n.variant), u && (c.metadata = Ci(Ci({}, null == n ? void 0 : n.metadata), {}, {
				payload: u,
				original_payload: null == n || null == (o = n.metadata) ? void 0 : o.payload
			})), s[t] = c;
		}
		return this.Nv || (this.$.warn(" Overriding feature flag details!", {
			flagDetails: t,
			overriddenPayloads: e,
			finalDetails: s
		}), this.Nv = !0), s;
	}
	getAllFeatureFlags() {
		const t = this.getFlagVariants(), i = this.getFlagPayloads();
		return Object.keys(t).map((e) => {
			const s = t[e];
			return {
				key: e,
				enabled: $e(s),
				variant: Se(s),
				payload: we(i[e])
			};
		});
	}
	getFlagVariants() {
		const t = fd(this.Op(vs), this.Op(as)), i = this.Op(ys);
		if (!i) return t || {};
		const e = mr({}, t || {}), s = Object.keys(i);
		for (let t = 0; s.length > t; t++) e[s[t]] = i[s[t]];
		return this.Nv || (this.$.warn(" Overriding feature flags!", {
			enabledFlags: t,
			overriddenFlags: i,
			finalFlags: e
		}), this.Nv = !0), e;
	}
	getFlagPayloads() {
		const t = fd(this.Op(ms), this.Op(as)), i = this.Op(bs);
		if (!i) return t || {};
		const e = mr({}, t || {}), s = Object.keys(i);
		for (let t = 0; s.length > t; t++) e[s[t]] = i[s[t]];
		return this.Nv || (this.$.warn(" Overriding feature flag payloads!", {
			flagPayloads: t,
			overriddenPayloads: i,
			finalPayloads: e
		}), this.Nv = !0), e;
	}
	reloadFeatureFlags() {
		this.Gv || this.Y.featureFlagsDisabled || this.op() || (this.Jv && this.$.warn("reloadFeatureFlags() was called inside an onFeatureFlags callback. This callback also runs when flags change in other tabs, so this can cause a request loop."), this.Wv && (this.Qv = !0), this.Hp || (this.Hp = setTimeout(() => {
			this.Up();
		}, 5), this.Bv.slice().forEach((t) => {
			try {
				t();
			} catch (t) {
				this.$.error("Error while running feature flags reloading callback", t);
			}
		})));
	}
	reloadFeatureFlagsAsync() {
		return !this.Xa || this.Gv || this.Y.featureFlagsDisabled || this.Y.remoteRequestsDisabled || this.op() ? Promise.resolve({ status: "skipped" }) : new Promise((t) => {
			this.zv.add(t), this.reloadFeatureFlags();
		});
	}
	Ap(t, i) {
		t.forEach((t) => t({ status: i })), t.clear();
	}
	Rp() {
		clearTimeout(this.Hp), this.Hp = void 0;
	}
	onReloading(t) {
		return this.Bv.push(t), () => {
			this.Bv = this.Bv.filter((i) => i !== t);
		};
	}
	ensureFlagsLoaded() {
		this.Uv || this.Wv || this.Hp || this.reloadFeatureFlags();
	}
	setAnonymousDistinctId(t) {
		this.$anon_distinct_id = t;
	}
	setReloadingPaused(t) {
		this.Gv = t;
	}
	resetFlagCallReported() {
		this.Ae(_s), this.Zv = /* @__PURE__ */ new Map(), this.rp = /* @__PURE__ */ new Map();
	}
	sendFlagCallsPendingCapture() {
		var t;
		if (0 !== this.Zv.size && !this.Kv && (null == (t = this.Xa) ? void 0 : t.canCapture) && !this.Xa.isRateLimited) {
			this.Kv = !0;
			try {
				const t = this.getFlagVariants();
				for (const e of Array.from(this.Zv.keys())) {
					var i;
					const s = this.Zv.get(e);
					if (!s) continue;
					const n = null == (i = this.Wp(e, t[e])) ? void 0 : i.calledKey;
					if (s.value !== String(t[e]) || s.calledKey && s.calledKey !== n || !wd(s.context, this.Vp())) this.Zv.delete(e);
					else if (this.getFeatureFlagResult(e), this.Zv.has(e)) break;
				}
			} finally {
				this.Kv = !1;
			}
		}
	}
	Up(t) {
		var i;
		this.Rp();
		const e = this.Xa;
		if (!e || this.Y.remoteRequestsDisabled || this.op()) return void this.Ap(this.zv, "skipped");
		if (this.Wv) return void (this.Qv = !0);
		const s = {
			token: e.projectToken,
			distinct_id: e.distinctId,
			groups: e.groups,
			$anon_distinct_id: this.$anon_distinct_id,
			person_properties: Ci(Ci(Ci({}, e.initialPersonProperties), this.Op("$stored_person_properties") || {}), {}, {
				$lib: e.library.name,
				$lib_version: e.library.version
			}),
			group_properties: this.Op(fs),
			timezone: zl()
		};
		O(e.deviceId) || (s.$device_id = e.deviceId), (null != t && t.disableFlags || this.Y.featureFlagsDisabled) && (s.disable_flags = !0);
		const n = this.jp();
		n.length && (s.evaluation_contexts = n);
		const r = this.qp();
		O(r) || (s.flag_keys = r);
		const o = this.Y.onlyEvaluateSurveyFeatureFlags, l = `/flags/?v=${this.pp.version}${o ? "&only_evaluate_survey_feature_flags=true" : ""}`, a = this.Vv, h = this.zv;
		this.zv = /* @__PURE__ */ new Set(), this.Hv = h, this.Wv = !0;
		const u = () => {
			this.Qv && (this.Qv = !1, this.Up());
		}, c = (t) => {
			var i;
			const e = this.Gp(t.json), n = 200 !== t.statusCode;
			if (this.Wv = !1, a !== this.Vv) return void u();
			if (this.Qp(t.statusCode), n || this.Qv || (this.$anon_distinct_id = void 0), s.disable_flags && !this.Qv) return void this.Ap(h, "skipped");
			this.Yv = !n;
			const r = [];
			t.error ? r.push(t.error instanceof Error && "AbortError" === t.error.name ? "timeout" : t.error instanceof Error ? vd : "unknown_error") : 200 !== t.statusCode && r.push(`api_error_${t.statusCode}`), e.errorsWhileComputingFlags && r.push("errors_while_computing_flags");
			const l = !!(null == (i = e.quotaLimited) ? void 0 : i.includes("feature_flags"));
			l && r.push("quota_limited"), this.Te({ [hs]: r }), l ? this.$.warn("You have hit your feature flags quota limit, and will not be able to load feature flags until the quota is reset.  Please visit https://posthog.com/docs/billing/limits-alerts to learn more.") : s.disable_flags || this.Bp(e, n, { partialResponse: o }), this.Ap(h, s.disable_flags ? "skipped" : r.length || !e.flags && !e.featureFlags ? "error" : "loaded"), u();
		}, d = (t) => {
			this.Wv = !1, a === this.Vv ? (this.Te({ [hs]: [vd] }), this.$.error("Feature flag request failed", t), this.Fp() && this.Tp(!0), this.Ap(h, "error"), u()) : u();
		};
		let v = null !== (i = this.Y.requestMaxRetries) && void 0 !== i ? i : 1;
		const f = () => v > 0 && a === this.Vv, p = () => {
			if (a !== this.Vv || !this.Xa || this.Y.remoteRequestsDisabled) return this.Wv = !1, this.Ap(h, "skipped"), void u();
			try {
				e.sendRequest(l, {
					target: "flags",
					method: "POST",
					body: s,
					compression: this.Y.compression,
					sentAt: "body",
					timeoutMs: this.Y.requestTimeoutMs
				}).then((t) => {
					if (((t) => cd.includes(t.statusCode) || ((t) => 0 === t.statusCode && t.error instanceof Error && "AbortError" === t.error.name)(t))(t) && f()) return v--, void setTimeout(p, 500);
					c(t);
				}).catch(d);
			} catch (t) {
				d(t);
			}
		};
		p();
	}
	Gp(t) {
		const i = null != t ? t : {}, e = this.pp.read;
		if (!e) return i;
		const { body: s, withoutTypedValues: n } = e(i);
		return n && !this.np && (this.np = !0, this.$.info("The /flags response has no typed flag values. Its flags are read as before.")), s;
	}
	op() {
		return Yl(this.tp, 3);
	}
	Qp(t) {
		this.tp = Ql(t, this.tp, 3, () => this.$.warn("Feature flag requests are failing before receiving an HTTP response; this can happen due to network issues, CORS, browser blocking, or ad blockers. Stopped refreshing feature flags; will try again when connectivity changes."));
	}
	Jp(t) {
		var i;
		return !this.Uv && !this.getFlags().length && !(null == (i = this.getFeatureFlagDetails(t)) ? void 0 : i.failed);
	}
	getFeatureFlag(t, i = {}) {
		var e;
		if (i.fresh && !this.Yv) return;
		if (this.Jp(t)) return void this.$.warn("getFeatureFlag for key \"" + t + ud);
		if (this.Np()) return;
		const s = this.getFeatureFlagResult(t, i);
		return null !== (e = null == s ? void 0 : s.variant) && void 0 !== e ? e : null == s ? void 0 : s.enabled;
	}
	getFeatureFlagDetails(t) {
		const i = this.zp()[t], e = this.pp.publicDetail;
		return i && e ? e(i) : i;
	}
	getFeatureFlagPayload(t) {
		const i = this.getFeatureFlagResult(t, { send_event: !1 });
		return null == i ? void 0 : i.payload;
	}
	getFeatureFlagResult(t, i = {}) {
		var e;
		if (i.fresh && !this.Yv) return;
		if (this.Jp(t)) return void this.$.warn("getFeatureFlagResult for key \"" + t + ud);
		if (this.Np()) return;
		const s = null == (e = this.Op("$feature_flag_details")) || null == (e = e[t]) ? void 0 : e.failed, n = s ? void 0 : this.Op(vs), r = s ? void 0 : this.Op(ms), o = this.Op(ys), l = !!o && {}.hasOwnProperty.call(o, t), a = l || !!n && t in n, h = l ? o[t] : null == n ? void 0 : n[t], u = this.Op(bs), c = u && {}.hasOwnProperty.call(u, t) ? u[t] : null == r ? void 0 : r[t], d = String(h), v = this.Op("$feature_flag_request_id") || void 0, f = this.Op("$feature_flag_evaluated_at") || void 0;
		let p, _ = this.Op("$flag_call_reported") || {};
		if (this.Y.deduplicateCallsPerSession) {
			var g;
			const t = null == (g = this.Xa) || null == (g = g.session) ? void 0 : g.sessionId, i = this.Op(gs);
			t && t !== i && (_ = {}, p = t);
		}
		if (!i.send_event && "send_event" in i) p && this.Te({
			[_s]: _,
			[gs]: p
		});
		else {
			var m, y, b, w;
			const i = !(null == (m = this.Xa) ? void 0 : m.canCapture), e = !i && !(null == (y = this.Xa) ? void 0 : y.isRateLimited), s = this.Wp(t, h), n = s ? s.calledKey : d, r = null == s ? void 0 : s.exposureKey, o = () => this.Zp(t, d, null == s ? void 0 : s.calledKey);
			var S, E;
			e ? this.Zv.delete(t) : (i && Object.keys(_).length > 0 && (_ = {}, this.Te({ [_s]: _ })), (!(null == (S = _[t]) ? void 0 : S.includes(n)) || r && !(null == (E = _[t]) ? void 0 : E.includes(r))) && o());
			const l = !(null == (b = _[t]) ? void 0 : b.includes(n)), a = !!r && !(null == (w = _[t]) ? void 0 : w.includes(r));
			if (e && s && (l || a)) {
				p && this.Te({
					[_s]: _,
					[gs]: p
				});
				const i = s.build(this.Kp(t, h, c, v, f)), e = l ? this.Yp(t, n, i.called, o) : void 0;
				a && i.exposure && this.Yp(t, r, i.exposure, o, e);
			} else if (e && l) {
				x(_[t]) ? _[t].push(d) : _[t] = [d], this.Te(Ci({ [_s]: _ }, p ? { [gs]: p } : {}));
				const i = this.Kp(t, h, c, v, f);
				this.Xp(i) || (this.tg(t, d), o());
			} else p && this.Te({
				[_s]: _,
				[gs]: p
			});
		}
		return a ? {
			key: t,
			enabled: !!h,
			variant: "string" == typeof h ? h : void 0,
			payload: we(c)
		} : void 0;
	}
	Kp(t, i, e, s, n) {
		var r, o, l, a, h, u, c, d, v, f, p, _, g;
		const m = this.zp()[t], y = [...null !== (r = this.Op("$feature_flag_errors")) && void 0 !== r ? r : []];
		O(i) && y.push((null == m ? void 0 : m.failed) ? "evaluation_failed" : "flag_missing");
		const b = {
			$feature_flag: t,
			$feature_flag_response: i,
			$feature_flag_payload: null != e ? e : null,
			$feature_flag_request_id: s,
			$feature_flag_evaluated_at: n,
			$feature_flag_bootstrapped_response: null !== (o = null == (l = this.Y.bootstrap) || null == (l = l.featureFlags) ? void 0 : l[t]) && void 0 !== o ? o : null,
			$feature_flag_bootstrapped_payload: null !== (a = null == (h = this.Y.bootstrap) || null == (h = h.featureFlagPayloads) ? void 0 : h[t]) && void 0 !== a ? a : null,
			$used_bootstrap_value: !this.Yv
		};
		O(null == m || null == (u = m.metadata) ? void 0 : u.has_experiment) || (b.$feature_flag_has_experiment = m.metadata.has_experiment), O(null == m || null == (c = m.metadata) ? void 0 : c.version) || (b.$feature_flag_version = m.metadata.version);
		const w = null !== (d = null == m || null == (v = m.reason) ? void 0 : v.description) && void 0 !== d ? d : null == m || null == (f = m.reason) ? void 0 : f.code;
		return w && (b.$feature_flag_reason = w), null != m && null != (p = m.metadata) && p.id && (b.$feature_flag_id = m.metadata.id), O(null == m ? void 0 : m.original_variant) && O(null == m ? void 0 : m.original_enabled) || (b.$feature_flag_original_response = O(m.original_variant) ? m.original_enabled : m.original_variant), null != m && null != (_ = m.metadata) && _.original_payload && (b.$feature_flag_original_payload = null == m || null == (g = m.metadata) ? void 0 : g.original_payload), y.length && (b.$feature_flag_error = y.join(",")), b;
	}
	Wp(t, i) {
		var e, s, n;
		const r = this.pp.flagEvents, o = this.Op(ys);
		if (!(!r || P(o) && E.call(o, t))) return r({
			key: t,
			response: i,
			groups: null !== (e = null == (s = this.Xa) ? void 0 : s.groups) && void 0 !== e ? e : {},
			record: null == (n = this.Op("$feature_flag_details")) ? void 0 : n[t]
		});
	}
	Yp(t, i, e, s, n) {
		var r;
		const o = this.Op("$flag_call_reported") || {}, l = t + i, a = this.rp.get(l) || 0;
		if ((null == (r = o[t]) ? void 0 : r.includes(i)) || a > 1) return;
		this.Te({ [_s]: Ci(Ci({}, o), {}, { [t]: [...o[t] || [], i].slice(-10) }) });
		let h, u, c = !1, d = !1;
		this.sp.set(e.properties, Ci(Ci({}, e.capture), {}, {
			failed() {
				c = !0;
			},
			resolved: (t) => (u = t.$session_id, h = JSON.stringify([
				t.distinct_id,
				t.$groups,
				u,
				t.$process_person_profile
			]), d = !!n && h !== n, !d)
		}));
		let v = !1;
		try {
			var f, p;
			v = !1 !== (null == (f = this.Xa) ? void 0 : f.capture(e.event, e.properties)) && !!(null == (p = this.Xa) ? void 0 : p.canCapture), v || s();
		} catch (t) {
			c = !0, this.$.error("Failed to capture " + e.event, t);
		}
		c && this.rp.set(l, a + 1);
		const _ = v && !c && !d;
		return _ || this.tg(t, i), this.Y.deduplicateCallsPerSession && u && u !== this.Op("$flag_call_reported_session_id") && this.Te({
			[_s]: _ ? { [t]: [i] } : {},
			[gs]: u
		}), h;
	}
	flagEventCapture(t) {
		return t ? this.sp.get(t) : void 0;
	}
	Xp(t) {
		try {
			var i;
			return !1 !== (null == (i = this.Xa) ? void 0 : i.capture("$feature_flag_called", t));
		} catch (t) {
			return this.$.error("Failed to capture feature flag call", t), !0;
		}
	}
	Zp(t, i, e) {
		this.Zv.set(t, {
			value: i,
			calledKey: e,
			context: this.Vp()
		});
	}
	Vp() {
		var t, i, e;
		return {
			distinctId: null == (t = this.Xa) ? void 0 : t.distinctId,
			groups: Ci({}, null == (i = this.Xa) ? void 0 : i.groups),
			sessionId: this.Y.deduplicateCallsPerSession ? null == (e = this.Xa) || null == (e = e.session) ? void 0 : e.sessionId : void 0
		};
	}
	tg(t, i) {
		const e = this.Op("$flag_call_reported") || {}, s = e[t];
		x(s) && s.includes(i) && (e[t] = s.filter((t) => t !== i), this.Te({ [_s]: e }));
	}
	getRemoteConfigPayload(t, i) {
		this.eg(t, i);
	}
	eg(t, i) {
		var e = this;
		return J(function* () {
			const s = e.Xa;
			if (!s) return;
			const n = {
				distinct_id: s.distinctId,
				token: s.projectToken,
				person_properties: {
					$lib: s.library.name,
					$lib_version: s.library.version
				}
			}, r = e.jp();
			r.length && (n.evaluation_contexts = r);
			const o = e.qp();
			let l;
			O(o) || (n.flag_keys = o);
			try {
				const i = (yield s.sendRequest("/flags/?v=2", {
					target: "flags",
					method: "POST",
					body: n,
					compression: e.Y.compression,
					sentAt: "body",
					timeoutMs: e.Y.requestTimeoutMs
				})).json, r = i ? yd(i, e.$).featureFlagPayloads : void 0;
				l = r && E.call(r, t) ? we(r[t] || void 0) : void 0;
			} catch (t) {
				e.$.error("Remote config feature flag request failed", t);
				return;
			}
			try {
				i(l);
			} catch (t) {
				e.$.error("Remote config feature flag callback failed", t);
			}
		})();
	}
	isFeatureEnabled(t, i = {}) {
		if (i.fresh && !this.Yv) return i.defaultValue;
		if (this.Jp(t)) return this.$.warn("isFeatureEnabled for key \"" + t + ud), i.defaultValue;
		const e = this.getFeatureFlag(t, i);
		return O(e) ? i.defaultValue : !!e;
	}
	addFeatureFlagsHandler(t) {
		this.featureFlagEventHandlers.push(t);
	}
	removeFeatureFlagsHandler(t) {
		this.featureFlagEventHandlers = this.featureFlagEventHandlers.filter((i) => i !== t);
	}
	receivedFeatureFlags(t, i, e) {
		this.Bp(t, i, e);
	}
	Bp(t, i, e) {
		if (!this.Xa) return;
		var s, n;
		this.Uv = !0, !1 !== (null == e ? void 0 : e.persist) && _d(t, e) && null != (s = this.gp) && null != (n = s.reconcileFeatureFlagsBeforeMerge) && n.call(s) && this.$p();
		const r = this.getFlagVariants(), o = !t.flags && x(t.featureFlags), l = ((t, i = {}, e = {}, s = {}, n, r = ad) => {
			const o = yd(t, r), l = o.flags, a = o.featureFlags, h = o.featureFlagPayloads;
			if (!a) return;
			const u = t.requestId, c = t.evaluatedAt;
			if (x(a)) {
				r.warn("v1 of the feature flags endpoint is deprecated. Please use the latest version.");
				const t = {};
				if (a) for (let i = 0; a.length > i; i++) t[a[i]] = !0;
				return {
					[ls]: a,
					[vs]: t,
					[as]: pd(s, a),
					[ms]: fd(e, s),
					[ds]: !1
				};
			}
			let d = a, v = h, f = l;
			if (_d(t, n)) {
				const t = (t) => ({}).hasOwnProperty.call(i, t) && !O(i[t]), r = Object.keys(d), o = v || {};
				d = Ci(Ci({}, i), d), v = Ci(Ci({}, e), o), (null != n && n.partialResponse || l) && r.forEach((t) => {
					t in o || null == v || delete v[t];
				}), f = l ? Ci(Ci({}, s), Object.fromEntries(Object.entries(l).filter(([i, e]) => !e.failed || !t(i)))) : pd(s, r);
			}
			return Ci(Ci({
				[ls]: Object.keys(md(d)),
				[vs]: d || {},
				[ms]: v || {},
				[as]: f || {},
				[ds]: !0 === t.minimalFlagCalledEvents
			}, u ? { [cs]: u } : {}), c ? { [us]: c } : {});
		})(t, r, o ? this.Op("$feature_flag_payloads") || {} : this.getFlagPayloads(), o ? this.Op("$feature_flag_details") || {} : this.zp(), e, this.$);
		if (l) if (!1 === (null == e ? void 0 : e.persist)) {
			const t = !O(this.Xa.kv.get(vs));
			this.Pp = l, t || this.Te(l);
		} else this.$p(), this.Lp(l, t, !!(null == e ? void 0 : e.partialResponse)), this.Te(l);
		else i && this.Fp();
		i || this.Sp() || (this.Xv = !1), this.Tp(i);
	}
	override(t, i = !1) {
		this.$.warn("override is deprecated. Please use overrideFeatureFlags instead."), this.overrideFeatureFlags({
			flags: t,
			suppressWarning: i
		});
	}
	overrideFeatureFlags(t) {
		this.ig(t);
	}
	ig(t) {
		if (this.Xa) {
			if (!1 === t) return this.Ae([ys, bs]), this.Tp(), void hd.info("All overrides cleared");
			if (x(t)) return this.Te({ [ys]: gd(t) }), this.Tp(), void hd.info("Flag overrides set", { flags: t });
			if (t && "object" == typeof t && ("flags" in t || "payloads" in t)) {
				var i;
				const e = t;
				this.Nv = Boolean(null !== (i = e.suppressWarning) && void 0 !== i && i);
				const s = {}, n = e.flags, r = e.payloads;
				n && (s[ys] = x(n) ? gd(n) : n), r && (s[bs] = r), Object.keys(s).length && this.Te(s), !1 === n && !1 === r ? this.Ae([ys, bs]) : !1 === n ? this.Ae(ys) : !1 === r && this.Ae(bs), this.Tp(), !1 === n ? hd.info("Flag overrides cleared") : n && hd.info("Flag overrides set", { flags: n }), !1 === r ? hd.info("Payload overrides cleared") : r && hd.info("Payload overrides set", { payloads: r });
				return;
			}
			if (t && "object" == typeof t) return this.Te({ [ys]: t }), this.Tp(), void hd.info("Flag overrides set", { flags: t });
			this.$.warn("Invalid overrideOptions provided to overrideFeatureFlags", { overrideOptions: t });
		} else this.$.warn("posthog.featureFlags.overrideFeatureFlags called before feature flags were ready");
	}
	onFeatureFlags(t) {
		if (this.addFeatureFlagsHandler(t), this.Uv) {
			const { flags: i, flagVariants: e } = this.ng();
			try {
				t(i, e);
			} catch (t) {
				this.$.error("Error while running feature flags callback", t);
			}
		}
		return () => this.removeFeatureFlagsHandler(t);
	}
	updateEarlyAccessFeatureEnrollment(t, i, e) {
		var s, n;
		const r = (this.Op("$early_access_features") || []).find((i) => i.flagKey === t), o = { [`$feature_enrollment/${t}`]: i }, l = {
			$feature_flag: t,
			$feature_enrollment: i,
			$set: o
		};
		r && (l.$early_access_feature_name = r.name), e && (l.$feature_enrollment_stage = e);
		const a = Ci(Ci({}, this.getFlagVariants()), {}, { [t]: i }), h = Ci({}, this.Op(as)), u = null == (s = h[t]) ? void 0 : s.failed, c = Ci({}, this.Op(ms));
		u && (delete h[t], delete c[t]), null == (n = this.gp) || n.markCrossTabFeatureFlagChanges(Ci(Ci({
			$active_feature_flags: [t],
			$enabled_feature_flags: [t]
		}, u ? {
			$feature_flag_details: [t],
			$feature_flag_payloads: [t]
		} : {}), {}, { $stored_person_properties: Object.keys(o) })), this.Te(Ci(Ci({
			[ls]: Object.keys(md(a)),
			[vs]: a
		}, u ? {
			[as]: h,
			[ms]: c
		} : {}), {}, { [ps]: Ci(Ci({}, this.Op("$stored_person_properties") || {}), o) })), this.Tp();
		try {
			var d;
			null == (d = this.Xa) || d.capture("$feature_enrollment_update", l);
		} catch (t) {
			this.$.error("Failed to capture early access feature enrollment", t);
		}
	}
	getEarlyAccessFeatures(t, i = !1, e) {
		const s = this.Op(os);
		!s || i ? this.sg(t, e) : t(s);
	}
	sg(t, i) {
		var e = this;
		return J(function* () {
			const s = e.Xa;
			if (!s) return;
			const n = i ? `&${i.map((t) => `stage=${t}`).join("&")}` : "";
			let r;
			try {
				const t = yield s.sendRequest(`/api/early_access_features/?token=${s.projectToken}${n}`, {
					target: "api",
					method: "GET",
					sentAt: "query"
				});
				if (!t.json) return;
				r = t.json.earlyAccessFeatures, e.Te({ [os]: r });
			} catch (t) {
				e.$.error("Early access feature request failed", t);
				return;
			}
			try {
				t(r);
			} catch (t) {
				e.$.error("Early access feature callback failed", t);
			}
		})();
	}
	ng() {
		const t = this.getFlags(), i = this.getFlagVariants();
		return {
			flags: t.filter((t) => i[t]),
			flagVariants: Object.keys(i).filter((t) => i[t]).reduce((t, e) => (t[e] = i[e], t), {})
		};
	}
	Tp(t) {
		this.Cp();
		const { flags: i, flagVariants: e } = this.ng(), s = this.Jv;
		this.Jv = !0, this.featureFlagEventHandlers.forEach((s) => {
			try {
				s(i, e, { errorsLoading: t });
			} catch (t) {
				this.$.error("Error while running feature flags callback", t);
			}
		}), this.Jv = s;
	}
	setPersonPropertiesForFlags(t, i = !0) {
		this.rg(t, i);
	}
	rg(t, i = !0) {
		const e = this.Op("$stored_person_properties") || {}, s = (null == t ? void 0 : t.$set) || ((null == t ? void 0 : t.$set_once) ? {} : t), n = null == t ? void 0 : t.$set_once, r = {};
		if (n) for (const t in n) ({}).hasOwnProperty.call(n, t) && (t in e || (r[t] = n[t]));
		this.Te({ [ps]: Ci(Ci(Ci({}, e), r), s) }), i && this.reloadFeatureFlags();
	}
	unsetPersonPropertiesForFlags(t, i = !0) {
		const e = Ci({}, this.Op("$stored_person_properties") || {});
		t.forEach((t) => {
			delete e[t];
		}), this.Te({ [ps]: e }), i && this.reloadFeatureFlags();
	}
	resetPersonPropertiesForFlags(t = !0) {
		this.Ae(ps), t && this.reloadFeatureFlags();
	}
	setGroupPropertiesForFlags(t, i = !0) {
		const e = this.Op("$stored_group_properties") || {}, s = Ci({}, e);
		for (const i of Object.keys(t)) s[i] = Ci(Ci({}, e[i]), t[i]);
		this.Te({ [fs]: s }), i && this.reloadFeatureFlags();
	}
	resetGroupPropertiesForFlags(t) {
		if (t) {
			const i = this.Op("$stored_group_properties") || {};
			this.Te({ [fs]: Ci(Ci({}, i), {}, { [t]: {} }) });
		} else this.Ae(fs);
	}
	reset() {
		this.Vv++, this.Ap(this.zv, "cancelled"), this.Ap(this.Hv, "cancelled"), this.Qv = !1, this.jv = {}, this.qv = {}, this.Pp = void 0, this.Uv = !1, this.Gv = !1, this.Yv = !1, this.$anon_distinct_id = void 0, this.Rp(), this.Nv = !1, this.tp = 0, this.Xv = !1, this.Zv = /* @__PURE__ */ new Map(), this.rp = /* @__PURE__ */ new Map();
	}
};
var Sd = (t) => P(t) && "value" in t ? t : void 0;
var Ed = (t) => R(t) ? t : M(t) || P(t) || !0 === t;
var kd = "$experiment_exposure";
var xd = "experiment_split";
var Td = "experiment";
var Pd = {
	targeting_match: ["targeted_release", "percentage_rollout"],
	[xd]: [Td],
	rollout_miss: ["percentage_rollout", Td],
	experiment_paused: [Td],
	holdout: [Td]
};
var Cd = "$feature_flag_config_version";
var Od = "$feature_flag_reason_code";
var Rd = "$feature_flag_rule_id";
var Id = "$feature_flag_rule_type";
var Fd = "$feature_flag_variant_key";
var Ad = "$feature_flag_experiment_id";
var Md = "$feature_flag_forced_variant";
var jd = [
	Cd,
	Od,
	Rd,
	Id,
	Fd
];
var Dd = [
	...jd,
	"$feature_flag_reason",
	Md,
	Ad
];
var Nd = [
	Cd,
	Od,
	Id,
	"$experiment_exposure_source",
	Ad,
	Md
];
var Ld = [
	"$feature_flag_id",
	"$feature_flag_version",
	"$feature_flag_request_id",
	"$feature_flag_evaluated_at"
];
var Bd = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var Ud = (t) => R(t) ? t : void 0;
var zd = {};
var Hd = (t) => M(t) && t % 1 == 0;
var qd = [["key", R], ["failed", D]];
var Wd = [
	["code", R],
	["condition_index", Hd],
	["description", R]
];
var Vd = [
	["id", Hd],
	["version", Hd],
	["description", R],
	["has_experiment", D],
	["config_version", Hd],
	["rule_type", R],
	["rule_id", R],
	["variant_key", R],
	["forced_variant", D],
	["experiment_id", Hd]
];
var Gd = (t, i) => {
	if (A(t)) return;
	if (!P(t)) throw zd;
	const e = {};
	for (const [s, n] of i) {
		const i = t[s];
		if (!A(i)) {
			if (!n(i)) throw zd;
			e[s] = i;
		}
	}
	return e;
};
var Kd = (t, i) => {
	const e = Gd(i, qd), s = null == i ? void 0 : i.value;
	if (!e || !(F(s) || D(s) || R(s) || P(s) || M(s) && isFinite(s))) throw zd;
	const n = i.metadata, r = Gd(n, Vd), o = !0 === e.failed, l = o ? null : s, a = M(l) || P(l), h = Ed(l);
	return {
		key: t,
		enabled: !1 !== h,
		variant: R(h) ? h : null,
		value: l,
		reason: Gd(i.reason, Wd),
		metadata: r || a ? Ci(Ci({}, r), {}, {
			payload: o ? null : a ? JSON.stringify(l) : null == n ? void 0 : n.payload,
			experiment_id: void 0
		}) : void 0,
		failed: o || void 0
	};
};
var Jd = [
	"config_version",
	"rule_type",
	"rule_id",
	"variant_key",
	"forced_variant"
];
var Yd = {
	version: 4,
	read(t) {
		const i = P(t) ? t.flags : void 0;
		let e = !1;
		if (!P(i)) {
			const i = P(t) ? t.featureFlags : void 0;
			return {
				body: t,
				withoutTypedValues: P(i) && Object.keys(i).length > 0
			};
		}
		const s = Object.fromEntries(Object.keys(i).map((t) => {
			const s = i[t];
			if (P(s) && !("value" in s)) return e = !0, [t, s];
			try {
				return [t, Kd(t, s)];
			} catch (i) {
				return [t, {
					key: t,
					enabled: !1
				}];
			}
		}));
		return {
			body: Ci(Ci({}, t), {}, { flags: s }),
			withoutTypedValues: e
		};
	},
	publicDetail(t) {
		if (!Sd(t)) return t;
		const i = Ci({}, t);
		if (delete i.value, P(i.metadata)) {
			const t = i.metadata = Ci({}, i.metadata);
			for (const i of Jd) delete t[i];
		}
		return i;
	},
	flagEvents(t) {
		const { key: i, response: e, record: s } = t, n = ((t) => {
			var i;
			const e = Sd(t), s = null == e ? void 0 : e.metadata;
			if (!e || 2 !== (null == s ? void 0 : s.config_version)) return;
			const n = Ud(null == (i = e.reason) ? void 0 : i.code) || void 0;
			let r, o, l;
			const a = n && E.call(Pd, n) ? Pd[n] : void 0, h = Ud(s.rule_id), u = Ud(s.rule_type);
			return !e.failed && a && h && Bd.test(h) && u && -1 !== a.indexOf(u) && (n !== xd ? (r = h, o = u) : R(s.variant_key) && (r = h, o = u, l = s.variant_key)), {
				reasonCode: n,
				ruleId: r,
				ruleType: o,
				variantKey: l
			};
		})(s), r = Sd(s);
		if (!n || !r || (r.failed ? !O(e) : Ed(r.value) !== e)) return;
		const { reasonCode: o, ruleId: l, ruleType: a, variantKey: h } = n, u = Object.keys(t.groups).sort().map((i) => [i, t.groups[i]]), c = { [Cd]: 2 };
		o && (c[Od] = o), l && (c[Rd] = l, c[Id] = a);
		const d = R(h);
		return d && (c[Fd] = h), {
			calledKey: JSON.stringify([
				e,
				u,
				2,
				o || null,
				l || null,
				a || null,
				d ? h : null
			]),
			exposureKey: d ? JSON.stringify([
				kd,
				u,
				2,
				l,
				h
			]) : void 0,
			build(t) {
				const s = Ci(Ci({}, t), c);
				delete s.$feature_flag_reason;
				const n = {
					event: "$feature_flag_called",
					properties: s,
					capture: {
						omit: Dd.filter((t) => !(t in s)),
						keep: jd
					}
				};
				if (!d) return {
					called: n,
					exposure: void 0
				};
				const r = {};
				for (const t of Ld) O(s[t]) || (r[t] = s[t]);
				return r.$feature_flag = i, r.$feature_flag_response = e, r[Fd] = h, r[Rd] = l, r.locally_evaluated = !1, {
					called: n,
					exposure: {
						event: kd,
						properties: r,
						capture: {
							omit: Nd,
							keep: []
						}
					}
				};
			}
		};
	}
};
var Qd = is("[FeatureFlags]");
var Xd = class {
	constructor(t, i = !1) {
		this.og = !1, this.update(t, i);
	}
	update(t, i) {
		this.lg = ((t, i) => {
			var e, s, n, r, o, l, a, h;
			return {
				bootstrap: {
					featureFlags: null !== (e = null == (s = t.bootstrap) ? void 0 : s.featureFlags) && void 0 !== e ? e : void 0,
					featureFlagPayloads: null !== (n = null == (r = t.bootstrap) ? void 0 : r.featureFlagPayloads) && void 0 !== n ? n : void 0
				},
				remoteRequestsDisabled: i,
				featureFlagsDisabled: !!t.advanced_disable_feature_flags,
				onlyEvaluateSurveyFeatureFlags: !!t.advanced_only_evaluate_survey_feature_flags,
				deduplicateCallsPerSession: !!t.advanced_feature_flags_dedup_per_session,
				cacheTtlMs: t.feature_flag_cache_ttl_ms,
				refreshIntervalMs: null !== (o = t.remote_config_refresh_interval_ms) && void 0 !== o ? o : 3e5,
				idleRefreshBackoff: O(t.remote_config_refresh_interval_ms),
				requestTimeoutMs: t.feature_flag_request_timeout_ms,
				requestMaxRetries: Math.max(0, null !== (l = t.feature_flag_request_max_retries) && void 0 !== l ? l : 1),
				compression: t.disable_compression ? void 0 : "best-available",
				evaluationContexts: null !== (a = null !== (h = t.evaluation_contexts) && void 0 !== h ? h : t.evaluation_environments) && void 0 !== a ? a : [],
				flagKeys: x(t.flag_keys) ? t.flag_keys : void 0
			};
		})(t, i), !t.evaluation_environments || t.evaluation_contexts || this.og || (Qd.warn("evaluation_environments is deprecated. Use evaluation_contexts instead. evaluation_environments will be removed in a future version."), this.og = !0), O(t.flag_keys) || x(t.flag_keys) || Qd.error("Invalid flag_keys found:", t.flag_keys, "Expected array of non-empty strings");
	}
	get() {
		return this.lg;
	}
};
var Zd = is("[Error tracking]");
var tv = "Refusing to render web experiment since the viewer is a likely bot";
var iv = {
	icontains: (t, i) => i.toLowerCase().indexOf(t.toLowerCase()) > -1,
	not_icontains: (t, i) => -1 === i.toLowerCase().indexOf(t.toLowerCase()),
	regex: (t, i) => Qs(i, t),
	not_regex: (t, i) => Zs.not_regex([t], [i]),
	exact: (t, i) => i === t,
	is_not: (t, i) => i !== t
};
var ev = is("[Conversations]");
var sv = "Conversations not available yet.";
function nv(t, i) {
	var e, s, n, r, o, l, a;
	const h = null !== (e = null == t ? void 0 : t.flushIntervalMs) && void 0 !== e ? e : 3e3, u = null !== (s = null == t ? void 0 : t.maxBufferSize) && void 0 !== s ? s : 100, c = (null == i ? void 0 : i.consoleCapture) ? void 0 : null !== (n = null == t ? void 0 : t.maxLogsPerInterval) && void 0 !== n ? n : 1e3, d = O(c) ? Math.max(u, 2048) : Math.max(u, c), v = Ci(Ci({}, function() {
		let t = "", i = "";
		try {
			var e;
			const s = "u" > typeof globalThis ? globalThis : "u" > typeof window ? window : void 0, n = null == s || null == (e = s.navigator) ? void 0 : e.userAgent;
			n && ([t, i] = li(n));
		} catch (t) {}
		return function(t, i) {
			const e = function(t) {
				if (t) return {}.hasOwnProperty.call(qe, t) ? qe[t] : t;
			}(t);
			return Ci(Ci({}, e ? { "os.name": e } : {}), i ? { "os.version": i } : {});
		}(t, i);
	}()), null == t ? void 0 : t.resourceAttributes);
	return {
		serviceName: null !== (r = null !== (o = null == v ? void 0 : v["service.name"]) && void 0 !== o ? o : null == t ? void 0 : t.serviceName) && void 0 !== r ? r : null == i ? void 0 : i.serviceNameDefault,
		serviceVersion: null !== (l = null == v ? void 0 : v["service.version"]) && void 0 !== l ? l : null == t ? void 0 : t.serviceVersion,
		environment: null !== (a = null == v ? void 0 : v["deployment.environment"]) && void 0 !== a ? a : null == t ? void 0 : t.environment,
		resourceAttributes: v,
		beforeSend: null == t ? void 0 : t.beforeSend,
		flushIntervalMs: h,
		maxBufferSize: u,
		maxQueueSize: d,
		maxBatchRecordsPerPost: 100,
		rateCapWindowMs: h,
		maxLogsPerInterval: c,
		backgroundFlushBudgetMs: 0,
		terminationFlushBudgetMs: 0
	};
}
var rv = [
	"debug",
	"log",
	"warn",
	"error",
	"info"
];
var ov = "console";
var lv = "__posthogHandledLogsRequestError";
var av = (t, i) => {
	const e = t instanceof Error ? t : new Error(i);
	return e[lv] = !0, e;
};
var hv = (t) => !!t && "object" == typeof t && !0 === t[lv];
var uv = class {
	get ag() {
		return Ci(Ci({}, this.$), {}, { error: (...t) => {
			t.some(hv) || this.$.error(...t);
		} });
	}
	constructor(t, i) {
		var e;
		this.iu = t, this.ug = i, this.name = "logs", this.cg = !1, this.hg = !1, this.dg = !1, this.$ = is("[logs]"), this.jh = [], this.fg = [], this.tp = 0, this.vg = !1, this.mo = !1, this.pg = [], this.gg = [], this.mg = !1, this.yg = !1, this.bg = !1, this._g = () => {
			var t, i;
			this.mo || (this.tp = 0, null == (t = this.pa) || t.onReconnect(), null == (i = this.wg) || i.onReconnect());
		}, this.cg = !!(null == (e = t.get()) ? void 0 : e.captureConsoleLogs);
	}
	get kg() {
		return !0;
	}
	Sg() {}
	xg() {
		if (!this.bg) {
			try {
				this._p = typeof window > "u" ? void 0 : window;
			} catch (t) {
				this._p = void 0;
			}
			this._p && (kr(this._p, "online", this._g), this.bg = !0);
		}
	}
	$g(t, i, e, s) {
		this.xg();
		const n = nv(this.iu.get(), e);
		return [new Xe(this.ma(t, i), n, this.ag, () => this.ug(), (t) => t(), void 0, s), n];
	}
	fa() {
		const t = this.iu.get();
		var i;
		return this.pa && this.va === t || (null == (i = this.pa) || i.reset(), this.va = t, [this.pa, this.Cg] = this.$g(() => this.jh, (t) => {
			this.jh = t;
		})), this.pa;
	}
	Tg() {
		const t = this.iu.get();
		var i;
		return this.wg && this.Mg === t || (null == (i = this.wg) || i.reset(), this.Mg = t, [this.wg, this.Ig] = this.$g(() => this.fg, (t) => {
			this.fg = t;
		}, {
			serviceNameDefault: "posthog-browser-logs",
			consoleCapture: !0
		}, ov)), this.wg;
	}
	setup(t) {
		if (!this.mo && !this.vg) return this.vg = !0, this.Xa = t, this.$ = t.logger.createLogger("[logs]"), Fc(t.kv.initialize(), () => {
			this.mo || this.wp(t);
		});
	}
	wp(t) {
		var i;
		this.xg(), null != (i = this.iu.get()) && i.captureConsoleLogs && (this.cg = !0), (this.cg || this.iu.remoteConfigWillArrive && t.kv.get(this.iu.captureHintKey)) && this.Eg();
		let e = !1;
		const s = t.onRemoteConfig((t) => {
			var i;
			e = t.ok && !0 === (null == (i = t.config.logs) ? void 0 : i.captureConsoleLogs), this.onRemoteConfig(t);
		});
		this.mo ? s.dispose() : (this.vu = s, e || this.loadIfEnabled());
	}
	dispose() {
		var t, i, e, s, n, r, o;
		this.mo || (this.mo = !0, this.Ag(), null == (t = this.vu) || t.dispose(), this.vu = void 0, this.Xa = void 0, this.dg = !1, null == (i = this._p) || i.removeEventListener("online", this._g), null == (e = this.Rg) || e.call(this), this.Rg = void 0, null == (s = this.pa) || s.clearQueue(), null == (n = this.wg) || n.clearQueue(), null == (r = this.pa) || r.reset(), null == (o = this.wg) || o.reset());
	}
	onRemoteConfig(t) {
		var i, e;
		if (this.mo) return;
		const s = t.ok ? null == (i = t.config.logs) ? void 0 : i.captureConsoleLogs : void 0;
		A(s) ? this.Og() : (null == (e = this.Xa) || e.kv.set(this.iu.captureHintKey, !!s), s ? (this.cg = !0, this.hg || this.Eg(), this.loadIfEnabled()) : this.Og());
	}
	reset() {
		var t, i, e, s;
		this.Ag(), null == (t = this.pa) || t.clearQueue(), this.jh = [], null == (i = this.pa) || i.reset(), null == (e = this.wg) || e.clearQueue(), this.fg = [], null == (s = this.wg) || s.reset(), this.tp = 0;
	}
	captureLog(t) {
		!this.mo && this.Xa && this.fa().captureLog(t);
	}
	captureConsoleLog(t) {
		!this.mo && this.Xa && this.Tg().captureLog(t);
	}
	captureBufferedConsoleLog(t, i, e) {
		!this.mo && this.Xa && this.Tg().captureLog(t, {
			context: i,
			occurredAtMs: e
		});
	}
	Tv() {
		var t;
		this.Ag(), null == (t = this.wg) || t.clearQueue(), this.fg = [];
	}
	Og() {
		this.cg || this.Ag();
	}
	Eg() {
		var t;
		if (this.mg || !(null == (t = this._p) ? void 0 : t.console)) return;
		const i = nv(this.iu.get()).maxBufferSize;
		let e = !0;
		this.gg.push(() => {
			e = !1;
		});
		for (const t of rv) {
			let s;
			try {
				s = bc(this._p.console[t]);
			} catch (t) {
				continue;
			}
			s && this.gg.push(Rc(this._p.console, t, (n) => {
				const r = (...s) => {
					try {
						e && this.Pg(t, s, i);
					} catch (t) {}
					return n.apply(this._p.console, s);
				};
				return r.__rrweb_original__ = s, r;
			}));
		}
		this.mg = !0, this.Fg = setTimeout(() => {
			this.Ag();
		}, 3e4);
	}
	Pg(t, i, e) {
		var s;
		if (this.mg && !this.yg && 0 !== i.length) if (null == (s = this.Xa) ? void 0 : s.canCapture) {
			if (e > this.pg.length) {
				this.yg = !0;
				try {
					this.pg.push({
						level: t,
						args: i,
						occurredAtMs: Date.now(),
						context: this.ug()
					});
				} finally {
					this.yg = !1;
				}
			}
		} else this.Ag();
	}
	Ag() {
		if (this.pg = [], this.mg) {
			this.mg = !1, this.Fg && (clearTimeout(this.Fg), this.Fg = void 0);
			for (const t of this.gg) t();
			this.gg = [];
		}
	}
	Dg() {
		const t = this.pg;
		return this.Ag(), t;
	}
	get logger() {
		return this.Lg || (this.Lg = {
			trace: (t, i) => this.captureLog({
				body: t,
				level: "trace",
				attributes: i
			}),
			debug: (t, i) => this.captureLog({
				body: t,
				level: "debug",
				attributes: i
			}),
			info: (t, i) => this.captureLog({
				body: t,
				level: "info",
				attributes: i
			}),
			warn: (t, i) => this.captureLog({
				body: t,
				level: "warn",
				attributes: i
			}),
			error: (t, i) => this.captureLog({
				body: t,
				level: "error",
				attributes: i
			}),
			fatal: (t, i) => this.captureLog({
				body: t,
				level: "fatal",
				attributes: i
			})
		}), this.Lg;
	}
	flushLogs(t) {
		this.Xa && (t ? this.Ng(t) : (this.pa && this.pa.flush().catch((t) => this.jg(t)), this.wg && this.wg.flush().catch((t) => this.jg(t))));
	}
	flush() {
		var t = this;
		return J(function* () {
			var i, e;
			const s = null == (i = t.pa) ? void 0 : i.flush().catch((i) => t.jg(i)), n = null == (e = t.wg) ? void 0 : e.flush().catch((i) => t.jg(i));
			yield s, yield n;
		})();
	}
	jg(t) {
		hv(t) || this.$.error("PostHog logs flush failed:", t);
	}
	loadIfEnabled() {
		if (this.mo || !this.cg || this.hg || this.dg) return;
		const t = this.Sg();
		if (t) {
			this.dg = !0;
			try {
				t((t, i) => {
					if (this.dg = !1, !this.mo && this.cg) if (t || !i) this.$.error("Could not load logs script", t), this.Ag();
					else {
						const t = this.Dg();
						this.Rg = i.initialize(this.Xa), this.hg = !0, t.length > 0 && i.replay(this.Xa, t);
					}
				});
			} catch (t) {
				throw this.dg = !1, t;
			}
		} else this.Ag();
	}
	ma(t, i) {
		const e = this.Xa;
		return {
			get isDisabled() {
				return !1;
			},
			get optedOut() {
				return !e.canCapture;
			},
			getPersistedProperty: (i) => i === f.LogsQueue ? t() : void 0,
			setPersistedProperty(t, e) {
				t === f.LogsQueue && i(null != e ? e : []);
			},
			Ml: (t) => this.Ml(t),
			getLibraryId: () => e.library.name,
			getLibraryVersion: () => e.library.version
		};
	}
	Ml(t) {
		return new Promise((i) => {
			if (Yl(this.tp, 3)) return void i({
				kind: "fatal",
				error: av(void 0, "logs endpoint is unreachable, dropping batch")
			});
			let e = !1;
			const s = (t) => {
				e || (e = !0, clearTimeout(n), i(t));
			}, n = setTimeout(() => {
				this.$.warn("Logs request timed out before receiving a response"), s({
					kind: "retry-later",
					error: av(void 0, "logs request timed out")
				});
			}, 9e4), r = this.kg;
			this.Xa.sendRequest("/i/v1/logs", {
				method: "POST",
				query: { token: this.Xa.projectToken },
				body: t,
				compression: "best-available",
				timeoutMs: 6e4
			}).then((t) => {
				var i;
				const e = t.statusCode;
				this.qg(e, r), e >= 200 && 300 > e ? s({ kind: "ok" }) : 413 === e ? s({ kind: "too-large" }) : 0 !== e && 408 !== e && 429 !== e && 500 > e ? s({
					kind: "fatal",
					error: /* @__PURE__ */ new Error(`logs request failed with status ${e}`)
				}) : 0 === e ? (t.error || this.$.warn("Logs request failed before receiving an HTTP response"), s({
					kind: "retry-later",
					error: av(t.error, "logs request failed before receiving an HTTP response")
				})) : s({
					kind: "retry-later",
					error: null !== (i = t.error) && void 0 !== i ? i : /* @__PURE__ */ new Error(`logs request failed with status ${e}`)
				});
			}, (t) => {
				s({
					kind: "retry-later",
					error: t
				});
			});
		});
	}
	qg(t, i) {
		(0 !== t || i) && (this.tp = Ql(t, this.tp, 3, () => this.$.warn("Log requests are failing before receiving an HTTP response; this can happen due to network issues, CORS, browser blocking, or ad blockers. Stopped sending logs; will try again when connectivity changes.")));
	}
	Ng(t) {
		this.jh.length > 0 && this.Bg(t, this.jh, this.Cg, this.Xa.library.name, (t) => {
			this.jh = t;
		}), this.fg.length > 0 && this.Bg(t, this.fg, this.Ig, ov, (t) => {
			this.fg = t;
		});
	}
	Bg(t, i, e, s, n) {
		if (0 === i.length) return;
		const r = i.map((t) => t.record);
		n([]);
		const o = Ye(r, Je(e, this.Xa.library.name, this.Xa.library.version), s, this.Xa.library.version);
		this.Xa.sendRequest("/i/v1/logs", {
			method: "POST",
			query: { token: this.Xa.projectToken },
			body: o,
			compression: "best-available",
			transport: t,
			timeoutMs: 6e4
		}).catch((t) => this.jg(t));
	}
};
var cv = [
	"count",
	"gauge",
	"histogram"
];
var dv = ({ type: t, name: i, value: e, unit: s, attributes: n, bounds: r }) => ({
	type: t,
	name: i,
	value: e,
	unit: s,
	attributes: n && Ci({}, n),
	bounds: x(r) ? r.slice() : r
});
var vv = is("[WebMCP]");
var fv = /* @__PURE__ */ new WeakMap();
var pv = 0;
var _v = /* @__PURE__ */ new Set([
	"$comment",
	"$defs",
	"$id",
	"$schema",
	"additionalProperties",
	"default",
	"definitions",
	"deprecated",
	"description",
	"examples",
	"minProperties",
	"properties",
	"readOnly",
	"required",
	"title",
	"type",
	"writeOnly"
]);
function gv(t) {
	if (t) return !0 === t ? {
		intent: !0,
		model: !0
	} : {
		intent: !1 !== t.intent,
		model: !1 !== t.model
	};
}
function mv(t, i) {
	return {}.hasOwnProperty.call(t, i);
}
function yv(t, i) {
	const e = Object.create(t);
	return i && Object.defineProperty(e, "inputSchema", {
		configurable: !0,
		enumerable: !0,
		writable: !0,
		value: i
	}), e;
}
function bv(t) {
	try {
		return P(t) && !0 === t.isError;
	} catch (t) {
		return !1;
	}
}
var wv = () => {
	var t;
	return null == (t = c.__PosthogExtensions__) || null == (t = t.webMCP) ? void 0 : t.captureToolCall;
};
gc.__defaultExtensionClasses = Ci({}, {
	featureFlags: class extends $d {
		constructor(t) {
			const i = new Xd(t.config, t.Lh());
			super(i), this.name = Au, this._instance = t, this.zg = i;
		}
		get gp() {
			return this._instance.persistence;
		}
		get pp() {
			return Yd;
		}
		updateConfig(t, i) {
			this.zg.update(t, i), this.mp();
		}
	},
	sessionRecording: class {
		get Y() {
			return this._instance.config;
		}
		get sd() {
			return this._instance.persistence;
		}
		get started() {
			var t;
			return !!(null == (t = this.Hg) ? void 0 : t.isStarted);
		}
		get status() {
			var t, i;
			return this.isReplayOff ? Sn : "awaiting_config" === this.Ug || "missing_config" === this.Ug ? this.Ug : null !== (t = null == (i = this.Hg) ? void 0 : i.status) && void 0 !== t ? t : this.Ug;
		}
		constructor(i) {
			if (this._instance = i, this._forceAllowLocalhostNetworkCapture = !1, this.Ug = Sn, this.Wg = void 0, this.Vg = !1, this.qr = void 0, this.pi = (() => {
				var i, e;
				if (!(null == s ? void 0 : s.visibilityState) || "visible" === s.visibilityState) return !0;
				const n = null == t || null == (i = t.performance) || null == (e = i.getEntriesByType) ? void 0 : e.call(i, "visibility-state");
				return !(null == n ? void 0 : n.length) || n.some((t) => "visible" === t.name);
			})(), this.Ci = () => {
				var t, i;
				"visible" === (null == s ? void 0 : s.visibilityState) && (this.pi = !0, null == (t = this.Hg) || null == (i = t.setDocumentWasEverVisible) || i.call(t, !0));
			}, !this._instance.sessionManager) throw Bc.error("started without valid sessionManager"), /* @__PURE__ */ new Error("[SessionRecording] started without valid sessionManager. This is a bug.");
			if ("always" === this.Y.cookieless_mode) throw new Error("[SessionRecording] cannot be used with cookieless_mode=\"always\"");
			const e = this._instance.get_property(fn);
			var n;
			R(e) && "!" === e[0] && (null == (n = this.sd) || n.unregister("$session_is_sampled")), null != s && s.addEventListener && kr(s, "visibilitychange", this.Ci);
		}
		initialize() {
			this.startIfEnabledOrStop();
		}
		dispose({ discardBufferedEvents: t = !1 } = {}) {
			var i;
			this.Vg = !0, null == s || null == (i = s.removeEventListener) || i.call(s, "visibilitychange", this.Ci), t ? this.Gg(!0) : this.stopRecording();
		}
		get Qg() {
			var i;
			const e = !!(null == (i = this._instance.get_property("$session_recording_remote_config")) ? void 0 : i.enabled), s = !this.Y.disable_session_recording, n = this.Y.disable_session_recording || this._instance.consent.isOptedOut();
			return t && e && s && !n;
		}
		get isReplayOff() {
			var t;
			return !!this.Y.disable_session_recording || this._instance.consent.isOptedOut() || !1 === (null == (t = this._instance.get_property("$session_recording_remote_config")) ? void 0 : t.enabled);
		}
		startIfEnabledOrStop(t) {
			if (this.Vg) return;
			var i;
			if (this.Hg) {
				if (this.qr !== (null == (i = this.Y.session_recording) ? void 0 : i.selectMaskingFn)) eo.Ae($n(this.Y)), this.Hg.discard({ discardProducerEvents: !0 }), this.qr = void 0;
				else if (this.Hg.isStarted && this.Qg) return void (this.Jg() || this.Gg(!0));
			}
			const e = !O(Object.assign) && !O(Array.from);
			this.Qg && e ? (this.Zg(t), Bc.info("starting")) : (this.Ug = Sn, this.stopRecording());
		}
		Zg(t) {
			var i, e;
			if (this.Qg) if ("awaiting_config" !== this.Ug && "missing_config" !== this.Ug && (this.Ug = En), (null == c || null == (i = c.__PosthogExtensions__) || null == (i = i.rrweb) ? void 0 : i.record) && (null == (e = c.__PosthogExtensions__) ? void 0 : e.initSessionRecording)) this.Kg(t);
			else {
				var s;
				const i = this._instance.sessionManager;
				null == (s = rs(this._instance)) || s(this._instance, this.Yg, (e) => {
					if (!this.Vg && this.Qg && this._instance.sessionManager === i) return e ? (this._instance.register_for_session({ $sdk_debug_recording_script_not_loaded: !0 }), Bc.error("could not load recorder", e)) : void this.Kg(t);
					this.Ug = "disabled";
				});
			}
		}
		stopRecording() {
			var t, i;
			null == (t = this.Wg) || t.call(this), this.Wg = void 0, null == (i = this.Hg) || i.stop();
		}
		Gg(t = !1) {
			var i, e, s;
			t && (this.qr || null != (i = this.Y.session_recording) && i.selectMaskingFn) && eo.Ae($n(this.Y)), null == (e = this.Wg) || e.call(this), this.Wg = void 0, null == (s = this.Hg) || s.discard({ discardProducerEvents: t }), this.qr = void 0;
		}
		Xg() {
			var t, i;
			null == (t = this.sd) || t.unregister("$session_is_sampled"), null == (i = this.sd) || i.unregister("$replay_sample_rate");
		}
		tm(t, i) {
			if (A(t)) return null;
			const e = M(t) ? t : parseFloat(t);
			return "number" != typeof (s = e) || !Number.isFinite(s) || 0 > s || s > 1 ? (Bc.warn(`${i} must be between 0 and 1. Ignoring invalid value:`, t), null) : e;
			var s;
		}
		im(t) {
			if (this.sd) {
				var i, e;
				const s = this.sd, n = () => {
					var i;
					const e = !1 === t.sessionRecording ? void 0 : t.sessionRecording, n = this.tm(null == (i = this.Y.session_recording) ? void 0 : i.sampleRate, "session_recording.sampleRate"), r = this.tm(null == e ? void 0 : e.sampleRate, "remote config sampleRate"), o = null != n ? n : r;
					A(o) && this.Xg();
					const l = null == e ? void 0 : e.minimumDurationMilliseconds;
					s.register({ [dn]: Ci(Ci({
						cache_timestamp: Date.now(),
						enabled: !!e
					}, e), {}, {
						networkPayloadCapture: Ci({ capturePerformance: t.capturePerformance }, null == e ? void 0 : e.networkPayloadCapture),
						canvasRecording: {
							enabled: null == e ? void 0 : e.recordCanvas,
							fps: null == e ? void 0 : e.canvasFps,
							quality: null == e ? void 0 : e.canvasQuality
						},
						sampleRate: o,
						minimumDurationMilliseconds: O(l) ? null : l,
						endpoint: null == e ? void 0 : e.endpoint,
						triggerMatchType: null == e ? void 0 : e.triggerMatchType,
						masking: null == e ? void 0 : e.masking,
						urlTriggers: null == e ? void 0 : e.urlTriggers,
						version: null == e ? void 0 : e.version,
						triggerGroups: null == e ? void 0 : e.triggerGroups
					}) });
				};
				n(), null == (i = this.Wg) || i.call(this), this.Wg = null == (e = this._instance.sessionManager) ? void 0 : e.onSessionId(n);
			}
		}
		onRemoteConfig(t) {
			const i = t.ok ? t.config : void 0;
			i && "sessionRecording" in i ? !1 === i.sessionRecording ? (this.im(i), this.Gg()) : (this.im(i), this.startIfEnabledOrStop()) : ("awaiting_config" === this.Ug && (this.Ug = "missing_config", this._instance.register_for_session({ [lr]: !0 }), Bc.warn("config refresh failed, recording will not start until page reload")), this.startIfEnabledOrStop());
		}
		log(t, i = "log") {
			var e;
			(null == (e = this.Hg) ? void 0 : e.log) ? this.Hg.log(t, i) : Bc.warn("log called before recorder was ready");
		}
		get Yg() {
			var t, i;
			const e = null == (t = this._instance) || null == (t = t.persistence) ? void 0 : t.get_property(dn);
			return (null == e || null == (i = e.scriptConfig) ? void 0 : i.script) || "lazy-recorder";
		}
		nm() {
			const t = this._instance.get_property(dn);
			if (!t) return !1;
			let i;
			try {
				i = "object" == typeof t ? t : JSON.parse(t);
			} catch (t) {
				return Bc.warn("persisted remote config for session recording is invalid and will be ignored", t), !1;
			}
			return !A(i.cache_timestamp) && 36e5 >= Date.now() - i.cache_timestamp;
		}
		Jg() {
			var t, i, e;
			return !(null == (t = this.Y.session_recording) ? void 0 : t.selectMaskingFn) || !(!0 !== (null == (i = c.__PosthogExtensions__) || null == (i = i.rrweb) || null == (i = i.record) ? void 0 : i.supportsSelectMasking) || !0 !== (null == (e = c.__PosthogExtensions__) || null == (e = e.initSessionRecording) ? void 0 : e.supportsSelectMasking) || this.Hg && !0 !== this.Hg.supportsSelectMasking) || (this.Ug = Sn, Bc.error("Session recording has not started: the recorder does not support selectMaskingFn."), !1);
		}
		Kg(t) {
			var i, e, s, n, r, o;
			if (this.Vg || !this.Qg || !this._instance.sessionManager) return void (this.Ug = Sn);
			if (!(null == (i = c.__PosthogExtensions__) ? void 0 : i.initSessionRecording)) return Bc.warn("Called on script loaded before session recording is available. This can be caused by adblockers."), void this._instance.register_for_session({ [or]: !0 });
			if (!this.Jg()) return;
			if (this.Hg || (this.Hg = null == (o = c.__PosthogExtensions__) ? void 0 : o.initSessionRecording(this._instance, this.pi), this.Hg._forceAllowLocalhostNetworkCapture = this._forceAllowLocalhostNetworkCapture), !this.Jg()) return void this.Gg(!0);
			if (!this.nm()) {
				if ("missing_config" === this.Ug || "awaiting_config" === this.Ug) return;
				this.Ug = "awaiting_config", Bc.info("persisted remote config is stale, requesting fresh config before starting"), new Wa(this._instance).load();
				return;
			}
			this.Ug = En, null == (e = (s = this.Hg).setDocumentWasEverVisible) || e.call(s, this.pi);
			const l = null == (n = this.Y.session_recording) ? void 0 : n.selectMaskingFn;
			this.Hg.start(t), this.qr = l, this.Hg.isStarted && l !== (null == (r = this.Y.session_recording) ? void 0 : r.selectMaskingFn) && this.startIfEnabledOrStop();
		}
		onRRwebEmit(t) {
			var i, e;
			null == (i = this.Hg) || null == (e = i.onRRwebEmit) || e.call(i, t);
		}
		overrideLinkedFlag() {
			var t, i;
			this.Hg || null == (i = this.sd) || i.register({ $replay_override_linked_flag: !0 }), null == (t = this.Hg) || t.overrideLinkedFlag();
		}
		overrideSampling() {
			var t, i;
			this.Hg || null == (i = this.sd) || i.register({ $replay_override_sampling: !0 }), null == (t = this.Hg) || t.overrideSampling();
		}
		overrideTrigger(t) {
			var i, e;
			this.Hg || null == (e = this.sd) || e.register({ ["url" === t ? "$replay_override_url_trigger" : "$replay_override_event_trigger"]: !0 }), null == (i = this.Hg) || i.overrideTrigger(t);
		}
		get sdkDebugProperties() {
			var t;
			if (this.isReplayOff) return { $recording_status: Sn };
			const i = {};
			for (const t of Uc) {
				var e;
				const s = null == (e = this._instance.sessionPersistence) ? void 0 : e.get_property(t);
				O(s) || (i[t] = s);
			}
			return Ci(Ci({}, i), (null == (t = this.Hg) ? void 0 : t.sdkDebugProperties) || { $recording_status: this.status });
		}
		tryAddCustomEvent(t, i) {
			var e;
			return !!(null == (e = this.Hg) ? void 0 : e.tryAddCustomEvent(t, i));
		}
		flushBeforeIdentityReset() {
			var t, i;
			null == (t = this.Hg) || null == (i = t.flushBeforeIdentityReset) || i.call(t);
		}
		stopBeforeOptOut() {
			var t, i;
			const e = this.Hg;
			e && (null == (t = e.flushBeforeIdentityReset) || t.call(e), e.isStarted && e.stop(), null == (i = e.flushBeforeIdentityReset) || i.call(e));
		}
		discardHeldDataOnStop() {
			var t, i;
			null == (t = this.Hg) || null == (i = t.discardHeldDataOnStop) || i.call(t);
		}
	},
	autocapture: class extends Fu {
		constructor(t) {
			super(new yc(t)), this.instance = t;
		}
	},
	historyAutocapture: class {
		constructor(t) {
			this.sm = !1, this._instance = t, this.rm = this.om();
		}
		initialize() {
			this.startIfEnabled();
		}
		get isEnabled() {
			const t = this.lm();
			return !!(t.path || t.search || this.am(t));
		}
		startIfEnabled() {
			this.isEnabled && (ts.info("History API monitoring enabled, starting..."), this.monitorHistoryChanges());
		}
		startIfEnabledOrStop() {
			this.stop(), this.rm = this.om(), this.startIfEnabled();
		}
		stop() {
			this.um && this.um(), this.um = void 0, this.hm && this.hm(), this.hm = void 0, ts.info("History API monitoring stopped");
		}
		monitorHistoryChanges() {
			t && t.history && (this.dm("pushState"), this.dm("replaceState"), this.fm(), this.am() && this.vm());
		}
		dm(i) {
			var e;
			if (!t || (null == (e = t.history[i]) ? void 0 : e.__posthog_wrapped__)) return;
			const s = this;
			Rc(t.history, i, (e) => function(n, r, o) {
				var l;
				s.pm(o) && s.gm(), e.call(this, n, r, o), s.ym(i, !s.sm && "popstate" !== (null == t || null == (l = t.event) ? void 0 : l.type));
			});
		}
		om() {
			const i = null == t ? void 0 : t.location;
			if (null == i ? void 0 : i.pathname) return {
				pathname: i.pathname,
				search: i.search,
				hash: i.hash
			};
		}
		lm() {
			const t = this._instance.config.capture_pageview;
			return "history_change" === t ? { path: !0 } : P(t) ? t : {};
		}
		am(t = this.lm()) {
			return !!t.hash && !this._instance.config.disable_capture_url_hashes;
		}
		bm(t) {
			const i = this.lm(), e = this.rm;
			return !(!e || !(i.path && t.pathname !== e.pathname || i.search && t.search !== e.search || this.am(i) && t.hash !== e.hash));
		}
		ym(t, i = !1) {
			try {
				i || this.gm();
				const e = this.om();
				if (!e) return;
				if (this.bm(e)) {
					const e = () => this._instance.capture(dr, { navigation_type: t });
					i ? (this._m = e, Promise.resolve().then(() => this.gm())) : e();
				}
				this.rm = e;
			} catch (i) {
				ts.error(`Error capturing ${t} pageview`, i);
			}
		}
		pm(i) {
			var e, s;
			return !(A(i) || !t) && (null == (e = Hl(String(i))) ? void 0 : e.href) !== (null == (s = t.location) ? void 0 : s.href);
		}
		gm() {
			const t = this._m;
			if (t) {
				this._m = void 0, this.sm = !0;
				try {
					t();
				} catch (t) {
					ts.error("Error capturing deferred pageview", t);
				} finally {
					this.sm = !1;
				}
				this.rm = this.om();
			}
		}
		fm() {
			if (this.um) return;
			const i = () => {
				this.ym("popstate");
			};
			kr(t, "popstate", i), this.um = () => {
				t && t.removeEventListener("popstate", i);
			};
		}
		vm() {
			if (this.hm) return;
			const i = () => {
				this.ym("hashchange");
			};
			kr(t, "hashchange", i), this.hm = () => {
				t && t.removeEventListener("hashchange", i);
			};
		}
	},
	heatmaps: class {
		get Y() {
			return this.instance.config;
		}
		constructor(t) {
			var i, e;
			this.Mv = !1, this.Lu = !1, this.wm = !1, this.km = 0, this.Sm = null, this.xm = /* @__PURE__ */ new WeakMap(), this.instance = t, this.Mv = !!(null == (i = this.instance.persistence) ? void 0 : i.props[Nn]);
			const s = null == (e = this.instance.persistence) ? void 0 : e.props[Ln];
			(F(s) || Vc(s)) && (this.$m = s), this.rageclicks = new Su(t.config.rageclick);
		}
		initialize() {
			this.startIfEnabled();
		}
		get flushIntervalMilliseconds() {
			let t = 5e3;
			return P(this.Y.capture_heatmaps) && this.Y.capture_heatmaps.flush_interval_milliseconds && (t = this.Y.capture_heatmaps.flush_interval_milliseconds), t;
		}
		get isEnabled() {
			var t;
			return 0 !== (null == (t = this.$m) ? void 0 : t.length) && (A(this.Y.capture_heatmaps) ? A(this.Y.enable_heatmaps) ? this.Mv : this.Y.enable_heatmaps : !1 !== this.Y.capture_heatmaps);
		}
		startIfEnabled() {
			if (this.isEnabled) {
				if (this.Lu) return;
				qc.info("starting..."), this.Cm(), this.Ci();
			} else {
				var t;
				clearInterval(null !== (t = this.Sm) && void 0 !== t ? t : void 0), this.Tm(), this.getAndClearBuffer();
			}
		}
		onRemoteConfig(t) {
			if (!t.ok) return;
			const i = t.config;
			if (!("heatmaps" in i)) return void (O(this.$m) && this.Mm(null));
			const e = i.heatmaps, s = P(n = e) && !0 === n.urlAllowlistEnforced && "all" !== n.captureMode ? "url_allowlist" === n.captureMode && Vc(n.urlAllowlist) ? n.urlAllowlist : [] : null;
			var n;
			const r = !!e && 0 !== (null == s ? void 0 : s.length), o = this.instance.persistence;
			if (o) {
				o.register({ [Nn]: r });
				const t = F(s) || !o.dh() && 2e3 >= JSON.stringify(s).length;
				e && t ? o.register({ [Ln]: s }) : o.unregister(Ln);
			}
			this.Mv = r, this.Mm(s), this.startIfEnabled();
		}
		Mm(t) {
			this.$m = t;
			const i = this.xe;
			if (t && i && !this.Im) for (const e of Object.keys(i)) zc(e, t) || delete i[e];
		}
		get Im() {
			return !(!this.Y.sanitize_properties && !this.Y.before_send);
		}
		filterHeatmapEvent(t) {
			const i = this.$m;
			if (!i) return t;
			const e = t.properties.$heatmap_data;
			if (!P(e)) return;
			const s = {};
			let n = !1;
			for (const t of Object.keys(e)) zc(t, i) && (s[t] = e[t], n = !0);
			if (!n) return;
			const r = Ci(Ci({}, t.properties), {}, { $heatmap_data: s });
			for (const t of Hc) delete r[t];
			const o = Ci(Ci({}, t), {}, { properties: r });
			return delete o.$set_once, o;
		}
		Em(t) {
			if (O(t)) return;
			const i = this.Am(t);
			if (!this.$m || this.Im || zc(i, this.$m)) return i;
			qc.info("not capturing heatmap data, URL is not in the capture URL allowlist", i);
		}
		Am(t) {
			const i = this.Y.disable_capture_url_hashes ? wi(t) : t, e = this.Y.custom_personal_data_properties;
			return Kl(i, this.Y.mask_personal_data_properties ? [...Gl, ...e || []] : [], ql);
		}
		getAndClearBuffer() {
			const t = this.xe;
			return this.xe = void 0, t;
		}
		discardPending() {
			this.km = Date.now(), this.xm = /* @__PURE__ */ new WeakMap(), clearTimeout(this.Rm), this.Rm = void 0, this.getAndClearBuffer();
		}
		Om(t) {
			if (!Wc(t.originalEvent) || this.km >= t.timestamp || !this.instance.is_capturing()) return;
			const i = this.xm.get(t.originalEvent);
			i && (this.xm.delete(t.originalEvent), this.vt(i.url, Ci(Ci({}, i.properties), {}, { type: "deadclick" })));
		}
		Ci() {
			this.Sm && clearInterval(this.Sm), this.Sm = "visible" === (null == s ? void 0 : s.visibilityState) ? setInterval(this.Gh.bind(this), this.flushIntervalMilliseconds) : null;
		}
		Cm() {
			t && s && (this.Pm = this.Gh.bind(this), kr(t, cr, this.Pm), this.Fm = (i) => this.Is(i || (null == t ? void 0 : t.event)), kr(s, "click", this.Fm, { capture: !0 }), this.Dm = (i) => this.Lm(i || (null == t ? void 0 : t.event)), kr(s, "mousemove", this.Dm, { capture: !0 }), this.Nm = new Ol(this.instance, Pl, this.Om.bind(this)), this.Nm.startIfEnabledOrStop(), this.jm = this.Ci.bind(this), kr(s, ws, this.jm), this.Lu = !0);
		}
		Tm() {
			var i;
			t && s && (this.Pm && t.removeEventListener(cr, this.Pm), this.Fm && s.removeEventListener("click", this.Fm, { capture: !0 }), this.Dm && s.removeEventListener("mousemove", this.Dm, { capture: !0 }), this.jm && s.removeEventListener(ws, this.jm), clearTimeout(this.Rm), this.Rm = void 0, null == (i = this.Nm) || i.stop(), this.xm = /* @__PURE__ */ new WeakMap(), this.Lu = !1);
		}
		qm(i, e) {
			const s = this.instance.scrollManager.scrollY(), n = this.instance.scrollManager.scrollX(), r = this.instance.scrollManager.scrollElement(), o = function(i, e, s) {
				let n = i;
				for (; n && ao(n) && !ho(n, "body");) {
					if (n === s) return !1;
					let i;
					try {
						var r, o, l;
						i = null == (r = null !== (o = null == (l = n.ownerDocument) ? void 0 : l.defaultView) && void 0 !== o ? o : t) ? void 0 : r.getComputedStyle(n).position;
					} catch (t) {
						return !1;
					}
					if (m(e, i)) return !0;
					n = Eo(n);
				}
				return !1;
			}(bo(i), ["fixed", "sticky"], r);
			return {
				x: i.clientX + (o ? 0 : n),
				y: i.clientY + (o ? 0 : s),
				target_fixed: o,
				type: e
			};
		}
		Is(i) {
			var e;
			if (lo(i.target) || !Wc(i) || !this.instance.is_capturing()) return;
			const s = this.Em(null == t ? void 0 : t.location.href);
			if (O(s)) return;
			const n = this.qm(i, "click");
			this.xm.set(i, {
				url: s,
				properties: n
			}), null != (e = this.rageclicks) && e.isRageClick(i.clientX, i.clientY, (/* @__PURE__ */ new Date()).getTime(), bo(i)) && Lo(bo(i), this.instance.config.rageclick) && this.vt(s, Ci(Ci({}, n), {}, { type: "rageclick" })), this.vt(s, n);
		}
		Lm(i) {
			if (lo(i.target) || !Wc(i)) return;
			O(this.Rm) && (this.wm = this.instance.is_capturing()), clearTimeout(this.Rm);
			const e = null == t ? void 0 : t.location.href;
			this.Rm = setTimeout(() => {
				if (this.Rm = void 0, !this.wm || !this.instance.is_capturing() || (null == t ? void 0 : t.location.href) !== e) return;
				const s = this.Em(e);
				O(s) || this.vt(s, this.qm(i, "mousemove"));
			}, 500);
		}
		vt(t, i) {
			(1e3 > this.Bm() || this.zm()) && (this.xe = this.xe || {}, this.xe[t] || (this.xe[t] = []), this.xe[t].push(i), 1e3 > this.Bm() || this.Gh());
		}
		Bm() {
			const t = this.xe;
			if (!t) return 0;
			let i = 0;
			for (const e of Object.keys(t)) i += t[e].length;
			return i;
		}
		zm() {
			return !O(this.$m) || this.instance.Lh();
		}
		Gh() {
			this.xe && !C(this.xe) && this.zm() && this.instance.capture("$$heatmap", { $heatmap_data: this.getAndClearBuffer() });
		}
	},
	deadClicksAutocapture: Ol,
	webVitalsAutocapture: class extends Lc {
		constructor(t) {
			super({
				getConfig: () => t.config,
				loadObservers: (i, e) => ((t, i, e) => {
					var s;
					const n = () => {
						const t = i(), e = c.__PosthogExtensions__, s = null == e ? void 0 : e.postHogWebVitalsCallbacksByFlavor;
						return (null == s ? void 0 : s[t]) || ("web-vitals" === t && O(s) ? null == e ? void 0 : e.postHogWebVitalsCallbacks : void 0);
					}, r = n();
					r ? e(r) : null == (s = rs(t)) || s(t, i(), (t) => {
						if (t) return void ts.error("[Web Vitals] failed to load script", t);
						const i = n();
						i ? e(i) : ts.error("[Web Vitals] callbacks not loaded - not starting");
					});
				})(t, i, e)
			});
		}
	},
	exceptionObserver: class {
		constructor(i) {
			this.xe = [], this.mo = !1, this.Fv = () => {
				if (!t || !this.isEnabled) return;
				const { wrapOnError: i, wrapUnhandledRejection: e, wrapConsoleError: s } = null !== (n = Pc) && void 0 !== n ? n : Pc = function({ builder: t, window: i, diagnosticPrefix: e, logger: s }) {
					return {
						wrapOnError(e) {
							i || null == s || s.info("window not available, cannot wrap onerror");
							const n = {
								next: $c(() => i.onerror, void 0),
								checksNext: !0
							};
							let r = e;
							const o = function(...i) {
								var e;
								r && Sc(r, () => t.buildFromUnknown((([t, i, e, s, n]) => {
									if (null != n) return n;
									if (R(t) && R(i) && i.length > 0 && "u" > typeof ErrorEvent) try {
										return new ErrorEvent("error", {
											message: t,
											filename: i,
											lineno: null != e ? e : 0,
											colno: null != s ? s : 0
										});
									} catch (t) {}
									return t;
								})(i), { mechanism: { handled: !1 } }));
								const { next: s } = n;
								return !!Ec(s) && null !== (e = s(...i)) && void 0 !== e && e;
							};
							return i.onerror = o, kc(o, n), () => {
								r = void 0, xc(i, "onerror", o, n);
							};
						},
						wrapUnhandledRejection(e, n = !1) {
							i || null == s || s.info("window not available, cannot wrap onUnhandledRejection");
							const r = {
								next: $c(() => i.onunhandledrejection, void 0),
								checksNext: !0
							};
							let o = e;
							const l = function(i) {
								var e;
								o && Sc(o, () => t.buildFromUnknown(i, { mechanism: { handled: !1 } }));
								const { next: s } = r;
								return Ec(s) ? null !== (e = s(i)) && void 0 !== e && e : n;
							};
							return i.onunhandledrejection = l, kc(l, r), () => {
								o = void 0, xc(i, "onunhandledrejection", l, r);
							};
						},
						wrapConsoleError(i) {
							const n = console;
							n || null == s || s.info("console not available, cannot wrap console.error");
							const r = {
								next: $c(() => n.error, void 0),
								checksNext: !0
							};
							let o = i;
							const l = function(...i) {
								o && !$c(() => i.length > 1 && R(i[0]) && (e.test(i[0]) || "rrweb logger error:" === i[0]), !1) && Sc(o, () => {
									let e;
									e = 1 == i.length ? i[0] : i.join(" ");
									const s = i.find((t) => t instanceof Error);
									return t.buildFromUnknown(s || e, {
										mechanism: {
											handled: !0,
											type: "onconsole"
										},
										syntheticException: /* @__PURE__ */ new Error("PostHog syntheticException"),
										skipFirstLines: 2
									});
								});
								const { next: s } = r;
								Ec(s) && s(...i);
							};
							return n.error = l, kc(l, r), $c(() => {
								l.__rrweb_original__ = bc(r.next);
							}, void 0), () => {
								o = void 0, xc(n, "error", l, r);
							};
						}
					};
				}({
					builder: an(),
					window: t,
					diagnosticPrefix: /^\[PostHog\.js\](?: |$)/,
					logger: Tc
				});
				var n;
				try {
					var r, o, l;
					this.Y.capture_unhandled_errors ? this.Hm || (this.Hm = i((t) => this.captureException(t, "capture_unhandled_errors"))) : (null == (r = this.Hm) || r.call(this), this.Hm = void 0), this.Y.capture_unhandled_rejections ? this.Um || (this.Um = e((t) => this.captureException(t, "capture_unhandled_rejections"))) : (null == (o = this.Um) || o.call(this), this.Um = void 0), this.Y.capture_console_errors ? this.Wm || (this.Wm = s((t) => this.captureException(t, "capture_console_errors"))) : (null == (l = this.Wm) || l.call(this), this.Wm = void 0);
				} catch (t) {
					Tc.error("failed to start", t), this.Vm();
				}
			}, this._instance = i, this.pe = function(t, i) {
				return new tt(Ci(Ci({}, function(t = {}) {
					var i, e, s, n;
					return {
						refillRate: null !== (i = null !== (e = t.exceptionRateLimiterRefillRate) && void 0 !== e ? e : t.__exceptionRateLimiterRefillRate) && void 0 !== i ? i : 1,
						bucketSize: null !== (s = null !== (n = t.exceptionRateLimiterBucketSize) && void 0 !== n ? n : t.__exceptionRateLimiterBucketSize) && void 0 !== s ? s : 10
					};
				}(t)), {}, {
					refillInterval: 1e4,
					$: i
				}));
			}(this._instance.config.error_tracking, Tc), this.Y = this.Gm(), this.startIfEnabledOrStop();
		}
		Gm() {
			var t;
			const i = this._instance.config.capture_exceptions;
			return O(i) && O(this.Qm) && this._instance.Lh() && !(null == (t = c._POSTHOG_REMOTE_CONFIG) || null == (t = t[this._instance.config.token]) ? void 0 : t.config) && (this.Qm = !!this._instance.get_property(Es)), function(t, i) {
				const e = {
					capture_unhandled_errors: !1,
					capture_unhandled_rejections: !1,
					capture_console_errors: !1
				};
				return P(t) ? Ci(Ci({}, e), t) : (O(t) ? i : t) ? Ci(Ci({}, e), {}, {
					capture_unhandled_errors: !0,
					capture_unhandled_rejections: !0
				}) : e;
			}(i, !1 !== this.Qm);
		}
		get isEnabled() {
			return !this.mo && (this.Y.capture_console_errors || this.Y.capture_unhandled_errors || this.Y.capture_unhandled_rejections);
		}
		startIfEnabledOrStop() {
			if (this.isEnabled) for (Tc.info("enabled"), this.Fv(); this.xe.length && this.isEnabled && !this.Jm();) {
				const t = this.xe.shift();
				t.consent === this._instance.consent.consent && t.cookielessMode === this._instance.config.cookieless_mode && this.captureException(t.properties, t.captureType, t.timestamp, t.capturedProperties, t.lastAttachedStep);
			}
			else this.Vm(), this.reset();
		}
		Jm() {
			return O(this._instance.config.capture_exceptions) && O(this.Qm);
		}
		reset() {
			this.xe = [];
		}
		dispose() {
			this.mo = !0, this.Vm(), this.reset();
		}
		Vm() {
			var t, i, e;
			null == (t = this.Hm) || t.call(this), this.Hm = void 0, null == (i = this.Um) || i.call(this), this.Um = void 0, null == (e = this.Wm) || e.call(this), this.Wm = void 0;
		}
		onRemoteConfig(t) {
			var i;
			t.ok && "autocaptureExceptions" in t.config ? (this.Qm = !!t.config.autocaptureExceptions, null == (i = this._instance.persistence) || i.register({ $exception_capture_enabled_server_side: this.Qm })) : O(this.Qm) && (this.Qm = !!this._instance.get_property(Es)), this.Y = this.Gm(), this.startIfEnabledOrStop();
		}
		onConfigChange(t = {}, i) {
			([
				"property_denylist",
				"sanitize_properties",
				"mask_personal_data_properties",
				"custom_personal_data_properties",
				"disable_capture_url_hashes",
				"error_tracking"
			].some((i) => i in t) || "person_profiles" in t && t.person_profiles !== (null == i ? void 0 : i.person_profiles)) && this.reset(), this.Y = this.Gm();
		}
		captureException(t, i, e, s, n) {
			try {
				var r, o;
				if (!this._instance.is_capturing()) return void this.reset();
				if (!this.isEnabled || i && !this.Y[i]) return;
				if (this.Jm()) {
					if (100 > this.xe.length) {
						var l;
						const s = null != e ? e : /* @__PURE__ */ new Date(), n = null == (l = this._instance.exceptions) ? void 0 : l.prepareExceptionProperties(t, s);
						n && this.xe.push({
							properties: t,
							capturedProperties: n.properties,
							lastAttachedStep: n.lastAttachedStep,
							timestamp: s,
							captureType: i,
							consent: this._instance.consent.consent,
							cookielessMode: this._instance.config.cookieless_mode
						});
					}
					return;
				}
				const c = null !== (h = null == (a = t) || null == (u = a.$exception_list) || null == (u = u[0]) ? void 0 : u.type) && void 0 !== h ? h : "Exception";
				if (this.pe.consumeRateLimit(c)) return void Tc.info("Skipping exception capture because of client rate limiting.", { exception: c });
				const d = "capture_console_errors" === i && !0 === (null == (r = t.$exception_list) || null == (r = r[0]) || null == (r = r.mechanism) ? void 0 : r.synthetic);
				null == (o = this._instance.exceptions) || o.sendExceptionEvent(t, e, s, n, d);
			} catch (t) {}
			var a, h, u;
		}
	},
	exceptions: class {
		constructor(t) {
			this.Zm = [], this.Km = an(), this._instance = t, this.Ym = me(this.Xm()), this.ty = new ye(this.Ym);
		}
		Zf() {
			const t = this._instance.get_property(en);
			this.Zm = x(t) ? t : [];
		}
		onConfigChange() {
			this.Ym = me(this.Xm()), this.ty.setConfig(this.Ym);
		}
		onRemoteConfig(t) {
			var i, e, s;
			if (!t.ok) return;
			const n = t.config;
			if (!("errorTracking" in n)) return;
			const r = null !== (i = null == (e = n.errorTracking) ? void 0 : e.suppressionRules) && void 0 !== i ? i : [], o = null == (s = n.errorTracking) ? void 0 : s.captureExtensionExceptions;
			this.Zm = r, this._instance.persistence && this._instance.persistence.register({
				[en]: this.Zm,
				[sn]: o
			});
		}
		get ey() {
			var t;
			const i = !!this._instance.get_property(sn), e = this._instance.config.error_tracking.captureExtensionExceptions;
			return null !== (t = null != e ? e : i) && void 0 !== t && t;
		}
		buildProperties(t, i) {
			return this.Km.buildFromUnknown(t, {
				syntheticException: null == i ? void 0 : i.syntheticException,
				mechanism: { handled: null == i ? void 0 : i.handled }
			});
		}
		addExceptionStep(t, i) {
			this.Ym.enabled && un(this.ty, t, i, Zd);
		}
		prepareExceptionProperties(t, i) {
			const e = !A(t.$exception_steps), s = this.iy(t), n = cn(t, this.Ym.enabled ? this.ty : void 0, Zd, {
				hasExplicitRelease: s,
				configuredRelease: s ? void 0 : this.ny()
			}), r = !e && x(n.$exception_steps) ? n.$exception_steps : void 0, o = (null == r ? void 0 : r.length) ? r[r.length - 1] : void 0;
			return {
				properties: this._instance.calculateEventProperties("$exception", n, i, void 0, !0),
				lastAttachedStep: o
			};
		}
		sendExceptionEvent(t, i, e, s, n) {
			try {
				const r = function(t, i, e) {
					if (A(t) || !x(t)) return;
					const s = t;
					return function(t, i, e) {
						if (0 === t.length) return !1;
						try {
							const e = t.reduce((t, { type: i, value: e }) => (R(i) && i.length > 0 && t.$exception_types.push(i), R(e) && e.length > 0 && t.$exception_values.push(e), t), {
								$exception_types: [],
								$exception_values: []
							});
							return i.some((t) => {
								const i = t.values.map((t) => {
									const i = Zs[t.operator], s = e[t.key];
									if (!i || !s) return !1;
									const n = x(t.value) ? t.value : [t.value];
									return n.length > 0 && i(n, s);
								});
								return "OR" === t.type ? i.some(Boolean) : i.every(Boolean);
							});
						} catch (t) {
							return e.warn("Failed to evaluate suppression rules. Capturing the exception.", t), !1;
						}
					}(s, i.suppressionRules, e) ? {
						step: "Exception dropped: matched a suppression rule",
						log: "Skipping exception capture because a suppression rule matched"
					} : !i.captureExtensionExceptions && function(t) {
						const i = t.flatMap((t) => {
							var i, e;
							return null !== (i = null == (e = t.stacktrace) ? void 0 : e.frames) && void 0 !== i ? i : [];
						}), e = i.filter(({ filename: t }) => !!t && on.some((i) => t.startsWith(i)));
						return 0 !== e.length && (!e.every(({ filename: t }) => !!t && t.startsWith(nn)) || t.some(({ type: t, value: i }) => "NoResponse" === t || R(i) && rn.some(({ value: t, exact: e }) => e ? i === t : i.includes(t))) && !i.some(({ in_app: t, filename: i }) => t && !(null == i ? void 0 : i.startsWith(nn))));
					}(s) ? {
						step: "Exception dropped: thrown by a browser extension",
						log: "Skipping exception capture because it was thrown by an extension"
					} : !i.captureExtensionExceptions && function(t) {
						return t.some(({ value: t }) => R(t) && ln.some((i) => t.includes(i)));
					}(s) ? {
						step: "Exception dropped: thrown by an injected browser script",
						log: "Skipping exception capture because it was thrown by an injected browser script"
					} : !i.capturePostHogExceptions && function(t) {
						var i, e, s, n;
						const r = null !== (i = null == (e = t[0]) || null == (e = e.stacktrace) ? void 0 : e.frames) && void 0 !== i ? i : [], o = r[r.length - 1];
						return null !== (s = null == o || null == (n = o.filename) ? void 0 : n.includes("posthog.com/static")) && void 0 !== s && s;
					}(s) ? {
						step: "Exception dropped: thrown by the PostHog SDK",
						log: "Skipping exception capture because it was thrown by the PostHog SDK"
					} : void 0;
				}(t.$exception_list, {
					suppressionRules: this.Zm,
					captureExtensionExceptions: this.ey,
					capturePostHogExceptions: !!n || !!this._instance.config.error_tracking.__capturePostHogExceptions
				}, Zd);
				if (r) return this.Ym.enabled && un(this.ty, r.step, void 0, Zd), void Zd.info(r.log);
				let o = t;
				if (!e) {
					const i = this.iy(t);
					o = cn(t, this.Ym.enabled ? this.ty : void 0, Zd, {
						hasExplicitRelease: i,
						configuredRelease: i ? void 0 : this.ny()
					});
				}
				try {
					const t = {
						_noTruncate: !0,
						_batchKey: "exceptionEvent",
						dv: !0,
						timestamp: i
					}, n = e ? this._instance.Ju("$exception", o, t, e) : this._instance.capture("$exception", o, t);
					return n && (e ? s && this.ty.clearThrough(s) : this.ty.clear()), n;
				} catch (t) {
					hn(t) || Zd.error("Failed to capture exception event. Dropping this exception.", t), e || this.ty.clear();
					return;
				}
			} catch (t) {
				hn(t) || Zd.error("Failed to process exception event. Ignoring this exception.", t);
				return;
			}
		}
		Xm() {
			var t, i;
			return null !== (t = null == (i = this._instance.config.error_tracking) ? void 0 : i.exception_steps) && void 0 !== t ? t : {};
		}
		iy(t) {
			const i = (i) => {
				var e, s;
				return null !== (e = null !== (s = t[i]) && void 0 !== s ? s : this._instance.getSessionProperty(i)) && void 0 !== e ? e : this._instance.get_property(i);
			};
			return !(A(i("$release_id")) && (A(i("$app_namespace")) || A(i("$app_version")) && A(i("$app_build"))));
		}
		ny() {
			var t;
			const i = null == (t = this._instance.config.error_tracking) ? void 0 : t.release;
			if (!P(i)) return;
			const e = (t) => R(t) && t.trim() || void 0, s = e(i.id);
			if (s && O(i.name) && O(i.version) && O(i.build)) return { $release_id: s };
			const n = e(i.name), r = e(i.version);
			if (O(i.id) && n && r) {
				const t = e(i.build);
				return Ci({
					$app_namespace: n,
					$app_version: r
				}, t ? { $app_build: t } : {});
			}
		}
	},
	productTours: class {
		constructor(t) {
			this.sy = !1, this._instance = t;
		}
		initialize() {
			var i;
			const e = this._instance.persistence;
			if (e && !(null == (i = e.isDisabled) ? void 0 : i.call(e)) && Kc.some((t) => t in e.props)) {
				e.unregister(Kc);
				try {
					var s;
					const i = null == t ? void 0 : t.localStorage;
					if (i) {
						const t = [];
						for (let e = 0; i.length > e; e++) {
							const s = i.key(e);
							s && Jc.some((t) => s.startsWith(t)) && t.push(s);
						}
						t.forEach((t) => i.removeItem(t));
					}
					null == t || null == (s = t.sessionStorage) || s.removeItem("ph_active_product_tour");
				} catch (t) {}
			}
		}
		oy() {
			this.sy || (this.sy = !0, Gc.warn("posthog.productTours is deprecated and does nothing. Product tours has been removed."));
		}
		loadIfEnabled() {}
		getProductTours(t, i = !1) {
			this.oy(), t([], { isLoaded: !0 });
		}
		getActiveProductTours(t) {
			this.oy(), t([], { isLoaded: !0 });
		}
		showProductTour(t) {
			this.oy();
		}
		previewTour(t) {
			this.oy();
		}
		dismissProductTour() {
			this.oy();
		}
		nextStep() {
			this.oy();
		}
		previousStep() {
			this.oy();
		}
		clearCache() {
			this.oy();
		}
		resetTour(t) {
			this.oy();
		}
		resetAllTours() {
			this.oy();
		}
		cancelPendingTour(t) {
			this.oy();
		}
	},
	siteApps: class {
		constructor(t) {
			this._instance = t, this.ly = 0, this.uy = [], this.apps = {};
		}
		get isEnabled() {
			return !!this._instance.config.opt_in_site_apps && !this._instance.config.require_subresource_integrity;
		}
		hy(t, i) {
			if (!i) return;
			const e = this.globalsForEvent(i);
			this.uy.push(e), this.uy.length > 1e3 && (this.uy = this.uy.slice(10));
		}
		get siteAppLoaders() {
			var t;
			return null == (t = c._POSTHOG_REMOTE_CONFIG) || null == (t = t[this._instance.config.token]) ? void 0 : t.siteApps;
		}
		initialize() {
			if (this._instance.config.opt_in_site_apps && !this.isEnabled && Yc.critical("opt_in_site_apps is ignored: require_subresource_integrity disables site apps"), this.isEnabled) {
				const t = this._instance._addCaptureHook(this.hy.bind(this));
				this.vy = () => {
					t(), this.uy = [], this.vy = void 0;
				};
			}
		}
		globalsForEvent(t) {
			var i, e, s, n, r, o, l;
			if (!t) throw new Error("Event payload is required");
			const a = {}, h = this._instance.get_property("$groups") || [], u = this._instance.get_property("$stored_group_properties") || {};
			for (const [t, i] of Object.entries(u)) a[t] = {
				id: h[t],
				type: t,
				properties: i
			};
			const { $set_once: c, $set: d } = t, v = Ci(Ci({}, t), {}, {
				properties: Ci(Ci(Ci({}, t.properties), d ? { $set: Ci(Ci({}, null !== (i = null == (e = t.properties) ? void 0 : e.$set) && void 0 !== i ? i : {}), d) } : {}), c ? { $set_once: Ci(Ci({}, null !== (s = null == (n = t.properties) ? void 0 : n.$set_once) && void 0 !== s ? s : {}), c) } : {}),
				elements_chain: null !== (r = null == (o = t.properties) ? void 0 : o.$elements_chain) && void 0 !== r ? r : "",
				distinct_id: null == (l = t.properties) ? void 0 : l.distinct_id
			});
			return delete v.$set, delete v.$set_once, {
				event: v,
				person: { properties: this._instance.get_property("$stored_person_properties") },
				groups: a
			};
		}
		py(t) {
			var i;
			const e = null == (i = t.tagName) ? void 0 : i.toLowerCase();
			if ("style" === e && this._instance.config.prepare_external_dependency_stylesheet) return this._instance.config.prepare_external_dependency_stylesheet(t) || (Yc.error("prepare_external_dependency_stylesheet returned null"), null);
			if ("script" === e && this._instance.config.prepare_external_dependency_script) return this._instance.config.prepare_external_dependency_script(t) || (Yc.error("prepare_external_dependency_script returned null"), null);
			return t;
		}
		gy() {
			var t, i, e, n, r, o, l, a;
			if (!this._instance.config.prepare_external_dependency_stylesheet && !this._instance.config.prepare_external_dependency_script) return () => {};
			const h = null == s ? void 0 : s.defaultView, u = null == h || null == (t = h.Node) ? void 0 : t.prototype;
			if (!h || !u) return () => {};
			if (this.ly++, this.my) return this.yy();
			const c = [], d = this, v = /* @__PURE__ */ new WeakSet(), f = (t, i, e) => {
				if (!(null == t ? void 0 : t[i])) return;
				const s = t[i];
				t[i] = e(s), c.push(() => {
					t[i] = s;
				});
			}, p = (t) => {
				if (v.has(t)) return t;
				const i = d.py(t);
				return i && v.add(i), i;
			}, _ = (t) => t.map((t) => "string" == typeof t ? t : p(t)).filter((t) => !F(t));
			return f(u, "appendChild", (t) => function(i) {
				const e = p(i);
				return e ? t.call(this, e) : i;
			}), f(u, "insertBefore", (t) => function(i, e) {
				const s = p(i);
				return s ? t.call(this, s, e) : i;
			}), f(u, "replaceChild", (t) => function(i, e) {
				const s = p(i);
				return s ? t.call(this, s, e) : e;
			}), [
				null == (i = h.Element) ? void 0 : i.prototype,
				null == (e = h.Document) ? void 0 : e.prototype,
				null == (n = h.DocumentFragment) ? void 0 : n.prototype
			].forEach((t) => {
				f(t, "append", (t) => function(...i) {
					return t.apply(this, _(i));
				}), f(t, "prepend", (t) => function(...i) {
					return t.apply(this, _(i));
				});
			}), [
				null == (r = h.Element) ? void 0 : r.prototype,
				null == (o = h.CharacterData) ? void 0 : o.prototype,
				null == (l = h.DocumentType) ? void 0 : l.prototype
			].forEach((t) => {
				f(t, "before", (t) => function(...i) {
					return t.apply(this, _(i));
				}), f(t, "after", (t) => function(...i) {
					return t.apply(this, _(i));
				}), f(t, "replaceWith", (t) => function(...i) {
					const e = _(i);
					return i.length && !e.length ? void 0 : t.apply(this, e);
				});
			}), f(null == (a = h.Element) ? void 0 : a.prototype, "insertAdjacentElement", (t) => function(i, e) {
				const s = p(e);
				return s ? t.call(this, i, s) : null;
			}), this.my = () => {
				c.forEach((t) => t()), this.my = void 0;
			}, this.yy();
		}
		yy() {
			let t = !1;
			return () => {
				var i;
				t || (t = !0, this.ly--, 0 === this.ly && (null == (i = this.my) || i.call(this)));
			};
		}
		by(t, i = !0) {
			const e = this.gy();
			try {
				const s = t(e);
				return i && e(), s;
			} catch (t) {
				throw e(), t;
			}
		}
		setupSiteApp(t) {
			const i = this.apps[t.id], e = () => {
				var e;
				!i.errored && this.uy.length && (Yc.info(`Processing ${this.uy.length} events for site app with id ${t.id}`), this.uy.forEach((t) => this.by(() => {
					var e;
					return null == (e = i.processEvent) ? void 0 : e.call(i, t);
				})), i.processedBuffer = !0), Object.values(this.apps).every((t) => t.processedBuffer || t.errored) && (null == (e = this.vy) || e.call(this));
			};
			let s = !1;
			const n = (n) => {
				i.errored = !n, i.loaded = !0, Yc.info(`Site app with id ${t.id} ${n ? "loaded" : "errored"}`), s && e();
			};
			try {
				const { processEvent: e } = this.by((i) => t.init({
					posthog: this._instance,
					callback(t) {
						i(), n(t);
					}
				}), !1);
				e && (i.processEvent = e), s = !0;
			} catch (i) {
				Yc.error(Qc + t.id, i), n(!1);
			}
			if (s && i.loaded) try {
				e();
			} catch (e) {
				Yc.error(`Error while processing buffered events PostHog app with config id ${t.id}`, e), i.errored = !0;
			}
		}
		_y() {
			const t = this.siteAppLoaders || [];
			for (const i of t) this.apps[i.id] = {
				id: i.id,
				loaded: !1,
				errored: !1,
				processedBuffer: !1
			};
			for (const i of t) this.setupSiteApp(i);
		}
		wy(t) {
			if (0 === Object.keys(this.apps).length) return;
			const i = this.globalsForEvent(t);
			for (const e of Object.values(this.apps)) try {
				this.by(() => {
					var t;
					return null == (t = e.processEvent) ? void 0 : t.call(e, i);
				});
			} catch (i) {
				Yc.error(`Error while processing event ${t.event} for site app ${e.id}`, i);
			}
		}
		onRemoteConfig(t) {
			var i, e, s;
			if (null == (i = this.siteAppLoaders) ? void 0 : i.length) return this.isEnabled ? (this._y(), void this._instance.on("eventCaptured", (t) => this.wy(t))) : void Yc.error("PostHog site apps are disabled. Enable the \"opt_in_site_apps\" config to proceed.");
			if (null == (e = this.vy) || e.call(this), !t.ok) return;
			const n = t.config;
			if (null == (s = n.siteApps) ? void 0 : s.length) if (this.isEnabled) for (const { id: t, url: i } of n.siteApps) {
				var r, o;
				c[`__$$ph_site_app_${t}`] = this._instance, null == (r = c.__PosthogExtensions__) || null == (o = r.loadSiteApp) || o.call(r, this._instance, i, (i) => {
					if (i) return Yc.error(Qc + t, i);
				});
			}
			else Yc.error("PostHog site apps are disabled. Enable the \"opt_in_site_apps\" config to proceed.");
		}
	},
	surveys: class extends nd {
		constructor(t) {
			super(new rd(t));
		}
	},
	tracingHeaders: class {
		constructor(t) {
			this._instance = t, this.ky = void 0, this.Sy = void 0, this.xy = void 0, this.$y = void 0, this.Cy = [], this.Ty = () => no(this._instance.config, this._instance.consent) ? er : this._instance.get_distinct_id(), this.My = () => no(this._instance.config, this._instance.consent) ? void 0 : this._instance.sessionManager, this.Fv = () => {
				const { hostnames: t, traceparentTargets: i } = this.Iy();
				var e, s;
				t || i ? (t || x(this.xy) || (this.xy = []), this.$y !== this.xy && (this.Vm(), this.$y = this.xy), O(this.ky) && (this.ky = null == (e = c.__PosthogExtensions__) || null == (e = e.tracingHeadersPatchFns) ? void 0 : e._patchXHR(this.xy, this.Ty, this._instance.sessionManager, this.Cy, this.My)), O(this.Sy) && (this.Sy = null == (s = c.__PosthogExtensions__) || null == (s = s.tracingHeadersPatchFns) ? void 0 : s._patchFetch(this.xy, this.Ty, this._instance.sessionManager, this.Cy, this.My))) : this.Vm();
			};
		}
		initialize() {
			this.startIfEnabledOrStop();
		}
		oc(t) {
			var i, e;
			(null == (i = c.__PosthogExtensions__) ? void 0 : i.tracingHeadersPatchFns) ? t() : null == (e = rs(this._instance)) || e(this._instance, "tracing-headers", (i) => {
				if (i) return Ic.error("failed to load script", i);
				t();
			});
		}
		Ey() {
			var t, i;
			return null !== (t = null !== (i = this._instance.config.tracing_headers) && void 0 !== i ? i : this._instance.config.addTracingHeaders) && void 0 !== t ? t : this._instance.config.__add_tracing_headers;
		}
		Ay() {
			const t = this.Ey();
			return x(t) ? (x(this.xy) ? this.xy.splice(0, this.xy.length, ...t) : this.xy = [...t], t.length > 0 ? this.xy : void 0) : !x(this.xy) || (this.xy.splice(0), t) ? (this.xy = t || void 0, this.xy) : void 0;
		}
		Ry() {
			const t = this._instance.config.trace_propagation_targets, i = x(t) ? t.filter((t) => R(t) && !!t) : [];
			return this.Cy.splice(0, this.Cy.length, ...i), i.length > 0 ? this.Cy : void 0;
		}
		Iy() {
			return {
				hostnames: this.Ay(),
				traceparentTargets: this.Ry()
			};
		}
		Vm() {
			var t, i;
			null == (t = this.ky) || t.call(this), null == (i = this.Sy) || i.call(this), this.ky = void 0, this.Sy = void 0;
		}
		startIfEnabledOrStop() {
			const { hostnames: t, traceparentTargets: i } = this.Iy();
			t || i ? this.oc(this.Fv) : this.Vm();
		}
	},
	toolbar: class {
		constructor(t) {
			this.instance = t;
		}
		initialize() {
			return this.maybeLoadToolbar();
		}
		maybeLoadToolbar(i = void 0, e = void 0, n = void 0) {
			var r, o;
			if (xr(this.instance.config)) return !1;
			if (!t || !s) return !1;
			i = null !== (r = i) && void 0 !== r ? r : t.location, n = null !== (o = n) && void 0 !== o ? o : t.history;
			try {
				if (!e) {
					try {
						t.localStorage.setItem("test", "test"), t.localStorage.removeItem("test");
					} catch (t) {
						return !1;
					}
					e = null == t ? void 0 : t.localStorage;
				}
				const s = ((t, i, e, s, n) => {
					const r = i ? ks(() => atob(decodeURIComponent(i))) || ks(() => decodeURIComponent(i)) : null;
					let o;
					return r && "ph_authorize" === r.action ? (o = r, o.source = "url", Object.keys(o).length > 0 && (r.desiredHash ? e.hash = r.desiredHash : n ? n.replaceState(n.state, "", e.pathname + e.search) : e.hash = "")) : (o = JSON.parse(s.getItem("_postHogToolbarParams") || "{}"), o.source = "localstorage", delete o.userIntent), o.token && o.token === t ? o : void 0;
				})(this.instance.config.token, od || ta(i.hash, "__posthog") || ta(i.hash, "state"), i, e, n);
				return !!s && (this.loadToolbar(s), !0);
			} catch (t) {
				return !1;
			}
		}
		loadToolbar(i) {
			const e = "custom" === this.instance.requestRouter.region && this.instance.config.advanced_disable_toolbar_metrics;
			return Ts(Ci(Ci({ token: this.instance.config.token }, i), {}, { apiURL: this.instance.requestRouter.endpointFor("ui") }, e ? { instrument: !1 } : {}), this.instance, ld, (t) => {
				var i;
				return null == (i = rs(this.instance)) ? void 0 : i(this.instance, "toolbar", t);
			}, (i) => kr(t, "turbolinks:load", i));
		}
		Oy(t) {
			return this.loadToolbar(t);
		}
		maybeLoadEditor(t = void 0, i = void 0, e = void 0) {
			return this.maybeLoadToolbar(t, i, e);
		}
	},
	experiments: class i {
		get Y() {
			return this._instance.config;
		}
		constructor(t) {
			this._instance = t, this.Py = 0, this.getWebExperimentsAndEvaluateDisplayLogic = (t = !1) => {
				this.getWebExperiments((t) => {
					i.Fy("retrieved web experiments from the server"), this.Dy = /* @__PURE__ */ new Map();
					const e = ++this.Py;
					t.forEach((t) => {
						if (t.feature_flag_key) {
							var s;
							this.Dy && (i.Fy("setting flag key ", t.feature_flag_key, " to web experiment ", t), null == (s = this.Dy) || s.set(t.feature_flag_key, t));
							const e = t.feature_flag_key, n = this._instance.getFeatureFlag(e);
							R(n) && t.variants[n] && this.Ly(t, n, e);
						} else if (t.variants) for (const s in t.variants) {
							const n = t.variants[s];
							i.Ny(n, this._instance) && this.jy(t.name, s, n.transforms, () => this.Py === e && i.qy(n, this._instance));
						}
					});
				}, t);
			}, this._instance.onFeatureFlags((t) => {
				this.onFeatureFlags(t);
			});
		}
		initialize() {
			var t, i;
			this.Y.disable_web_experiments || this.Y.disable_external_dependency_loading || this._is_bot() || null != (t = c.__PosthogExtensions__) && null != (t = t.webExperiments) && t.createHtmlSanitizer || null == (i = rs(this._instance)) || i(this._instance, "web-experiments", () => {});
		}
		onFeatureFlags(t) {
			if (this._is_bot()) i.Fy(tv);
			else if (!this.Y.disable_web_experiments) {
				if (A(this.Dy)) return this.Dy = /* @__PURE__ */ new Map(), this.loadIfEnabled(), void this.previewWebExperiment();
				i.Fy("applying feature flags", t), t.forEach((t) => {
					var i;
					if (this.Dy && (null == (i = this.Dy) ? void 0 : i.has(t))) {
						var e;
						const i = this._instance.getFeatureFlag(t), s = null == (e = this.Dy) ? void 0 : e.get(t);
						i && null != s && s.variants[i] && this.Ly(s, i, t);
					}
				});
			}
		}
		previewWebExperiment() {
			const t = i.getWindowLocation();
			if (null == t ? void 0 : t.search) {
				const e = Zl(null == t ? void 0 : t.search, "__experiment_id"), s = Zl(null == t ? void 0 : t.search, "__experiment_variant");
				e && s && (i.Fy(`previewing web experiments ${e} && ${s}`), this.getWebExperiments((t) => {
					this.By(parseInt(e), s, t);
				}, !1, !0));
			}
		}
		loadIfEnabled() {
			this.Y.disable_web_experiments || this.getWebExperimentsAndEvaluateDisplayLogic();
		}
		getWebExperiments(t, i, e) {
			if (this.Y.disable_web_experiments && !e) return t([]);
			const s = this._instance.get_property("$web_experiments");
			if (s && !i) return t(s);
			this._instance._send_request({
				url: this._instance.requestRouter.endpointFor("api", `/api/web_experiments/?token=${this.Y.token}`),
				method: "GET",
				timestampMode: "query",
				callback: (i) => t(200 === i.statusCode && i.json && i.json.experiments || [])
			});
		}
		By(t, e, s) {
			const n = s.filter((i) => i.id === t);
			n && n.length > 0 && (i.Fy(`Previewing web experiment [${n[0].name}] with variant [${e}]`), this.jy(n[0].name, e, n[0].variants[e].transforms));
		}
		Ly(t, e, s) {
			const n = this.Py, r = t.variants[e];
			i.qy(r, this._instance) ? this.jy(t.name, e, r.transforms, () => this.Py === n && this._instance.getFeatureFlag(s, { send_event: !1 }) === e && i.qy(r, this._instance)) : i.Fy(`skipping variant ${e} of experiment ${t.name} because this page does not match its url conditions`);
		}
		static Ny(t, e) {
			return !A(t.conditions) && i.qy(t, e) && i.zy(t);
		}
		static qy(t, e) {
			var s;
			if (A(t.conditions) || A(null == (s = t.conditions) ? void 0 : s.url)) return !0;
			const n = i.getWindowLocation();
			if (n) {
				var r, o, l;
				const i = oo(e, n.href);
				return !(null == (r = t.conditions) ? void 0 : r.url) || iv[null !== (o = null == (l = t.conditions) ? void 0 : l.urlMatchType) && void 0 !== o ? o : "icontains"](t.conditions.url, i);
			}
			return !1;
		}
		static getWindowLocation() {
			return null == t ? void 0 : t.location;
		}
		static zy(t) {
			var i;
			if (A(t.conditions) || A(null == (i = t.conditions) ? void 0 : i.utm)) return !0;
			const e = na();
			if (e.utm_source) {
				var s, n, r, o, l, a, h, u;
				const i = !(null == (s = t.conditions) || null == (s = s.utm) ? void 0 : s.utm_campaign) || (null == (n = t.conditions) || null == (n = n.utm) ? void 0 : n.utm_campaign) == e.utm_campaign, c = !(null == (r = t.conditions) || null == (r = r.utm) ? void 0 : r.utm_source) || (null == (o = t.conditions) || null == (o = o.utm) ? void 0 : o.utm_source) == e.utm_source, d = !(null == (l = t.conditions) || null == (l = l.utm) ? void 0 : l.utm_medium) || (null == (a = t.conditions) || null == (a = a.utm) ? void 0 : a.utm_medium) == e.utm_medium, v = !(null == (h = t.conditions) || null == (h = h.utm) ? void 0 : h.utm_term) || (null == (u = t.conditions) || null == (u = u.utm) ? void 0 : u.utm_term) == e.utm_term;
				return i && d && v && c;
			}
			return !1;
		}
		static Fy(t, ...i) {
			ts.info(`[WebExperiments] ${t}`, i);
		}
		static Hy(t, ...i) {
			ts.warn(`[WebExperiments] ${t}`, i);
		}
		jy(t, e, s, n = () => !0) {
			var r;
			if (this._is_bot()) return void i.Fy(tv);
			if ("control" === e) return void i.Fy("Control variants leave the page unmodified.");
			const o = (r) => {
				this.Y.disable_web_experiments || this._is_bot() || !n() ? i.Fy(`skipping stale variant ${e} for experiment ${t}`) : i.Uy(t, e, s, r);
			};
			if (this.Wy) return void this.Wy.push(o);
			const l = null == (r = c.__PosthogExtensions__) || null == (r = r.webExperiments) ? void 0 : r.createHtmlSanitizer;
			if (l || !s.some((t) => t.selector && t.html)) return i.Uy(t, e, s, l);
			const a = this.Wy = [o];
			this.Vy((t) => {
				this.Wy = void 0, a.forEach((i) => i(t));
			});
		}
		static Uy(t, e, s, n) {
			s.forEach((s) => {
				if (s.selector) {
					var r;
					i.Fy(`applying transform of variant ${e} for experiment ${t} `, s);
					const o = null == (r = document) ? void 0 : r.querySelectorAll(s.selector);
					if (!(null == o ? void 0 : o.length)) return void i.Hy(`no element on this page matches selector ${s.selector} of variant ${e} for experiment ${t}`);
					const l = s.html && (null == n ? void 0 : n(s.html));
					o.forEach((t) => {
						if ("script" === t.localName.toLowerCase()) return;
						const i = t;
						l && (i.innerHTML = l(t)), s.css && i.setAttribute("style", s.css);
					});
				}
			});
		}
		Vy(t) {
			let e = !1;
			const s = (s, r) => {
				e || (e = !0, clearTimeout(n), s || i.Hy("skipping html transforms because the sanitizer could not be loaded", r), t(s));
			}, n = setTimeout(() => s(void 0, "timed out"), 1e4), r = rs(this._instance);
			if (!r) return s(void 0);
			r(this._instance, "web-experiments", (t) => {
				var i;
				const e = null == (i = c.__PosthogExtensions__) || null == (i = i.webExperiments) ? void 0 : i.createHtmlSanitizer;
				s(t ? void 0 : e, t);
			});
		}
		_is_bot() {
			return e && this._instance ? au(e, this.Y.custom_blocked_useragents) : void 0;
		}
	},
	conversations: class {
		constructor(t) {
			this._instance = t, this.Gy = void 0, this._conversationsManager = null, this.Qy = !1, this.Ye = null, this.Jy = !1, this.Zy = 0, this.Ky = null, this.Yy = null;
		}
		initialize() {
			this.loadIfEnabled();
		}
		onRemoteConfig(t) {
			if (this._instance.config.disable_conversations) return void (this.Ky = null);
			if (this.Xy = t.ok, !t.ok) return;
			const i = t.config.conversations;
			A(i) ? this.Ky = null : (D(i) ? this.Gy = i : (this.Gy = i.enabled, this.Ye = i), this.Gy || (this.Ky = null), this.loadIfEnabled());
		}
		reset() {
			var t;
			null == (t = this._conversationsManager) || t.reset(), this._conversationsManager = null, this.Zy++, this.Gy = void 0, this.Ye = null, this.Xy = void 0, this.Jy = !1, this.Ky = null;
		}
		loadIfEnabled() {
			if (this._conversationsManager) return;
			if (this.Qy) return;
			if (this._instance.config.disable_conversations) return;
			if (xr(this._instance.config)) return;
			if (this._instance.config.cookieless_mode && this._instance.consent.isOptedOut()) return;
			const t = null == c ? void 0 : c.__PosthogExtensions__;
			if (t && !O(this.Gy) && this.Gy) if (this.Ye && this.Ye.token) {
				this.Qy = !0;
				try {
					const i = t.initConversations;
					if (i) return this.tb(i), void (this.Qy = !1);
					const e = rs(this._instance);
					if (!e) return void this.eb(Tn);
					const s = this.Zy;
					e(this._instance, "conversations", (i) => {
						if (s !== this.Zy) return this.Qy = !1, void this.loadIfEnabled();
						i || !t.initConversations ? this.eb("Could not load conversations script", i) : this.tb(t.initConversations), this.Qy = !1;
					});
				} catch (t) {
					this.eb("Error initializing conversations", t), this.Qy = !1;
				}
			} else ev.error("Conversations enabled but missing token in remote config.");
		}
		tb(t) {
			if (this.Ye) {
				try {
					this._conversationsManager = t(this.Ye, this._instance), this.Jy = !1, ev.info("Conversations loaded successfully");
				} catch (t) {
					this.eb("Error completing conversations initialization", t);
					return;
				}
				this.Yy && this._conversationsManager.setTheme(this.Yy), this.ib();
			} else ev.error("Cannot complete initialization: remote config is null");
		}
		ib() {
			const t = this.Ky;
			this.Ky = null, this._conversationsManager && t && ("open" === t ? this._conversationsManager.open() : this._conversationsManager.close());
		}
		eb(t, i) {
			ev.error(t, i), this._conversationsManager = null, this.Qy = !1, this.Jy = !0;
		}
		show() {
			this._conversationsManager ? this._conversationsManager.show() : ev.warn("Conversations not loaded yet.");
		}
		hide() {
			"open" === this.Ky && (this.Ky = null), this._conversationsManager && this._conversationsManager.hide();
		}
		open() {
			this._conversationsManager ? (this.Ky = null, this._conversationsManager.open()) : this.Ky = "open";
		}
		close() {
			this._conversationsManager ? (this.Ky = null, this._conversationsManager.close()) : this.Ky = "close";
		}
		setTheme(t) {
			var i, e;
			this.Yy = Ci(Ci(Ci({}, this.Yy), t), {}, { dark: Ci(Ci({}, null == (i = this.Yy) ? void 0 : i.dark), null == t ? void 0 : t.dark) }), null == (e = this._conversationsManager) || e.setTheme(t);
		}
		isAvailable() {
			return !0 === this.Gy && !F(this._conversationsManager);
		}
		getUnavailableReason() {
			return this.isAvailable() ? null : this._instance.config.disable_conversations ? "disabled_by_config" : xr(this._instance.config) ? "disabled_for_toolbar" : this._instance.config.cookieless_mode && this._instance.consent.isOptedOut() ? "consent_opted_out" : !1 === this.Xy ? "remote_config_failed" : O(this.Gy) ? this.Xy ? "disabled_in_project" : "remote_config_pending" : this.Gy ? A(this.Ye) || !this.Ye.token ? "missing_token" : (null == c ? void 0 : c.__PosthogExtensions__) ? this.Qy ? "initializing" : this.Jy ? "load_failed" : "not_loaded" : "extensions_unavailable" : "disabled_in_project";
		}
		isVisible() {
			var t, i;
			return null !== (t = null == (i = this._conversationsManager) ? void 0 : i.isVisible()) && void 0 !== t && t;
		}
		sendMessage(t, i, e) {
			var s = this;
			return J(function* () {
				return s._conversationsManager ? s._conversationsManager.sendMessage(t, i, e) : (ev.warn(sv), null);
			})();
		}
		getMessages(t, i) {
			var e = this;
			return J(function* () {
				return e._conversationsManager ? e._conversationsManager.getMessages(t, i) : (ev.warn(sv), null);
			})();
		}
		markAsRead(t) {
			var i = this;
			return J(function* () {
				return i._conversationsManager ? i._conversationsManager.markAsRead(t) : (ev.warn(sv), null);
			})();
		}
		getTickets(t) {
			var i = this;
			return J(function* () {
				return i._conversationsManager ? i._conversationsManager.getTickets(t) : (ev.warn(sv), null);
			})();
		}
		requestRestoreLink(t) {
			var i = this;
			return J(function* () {
				return i._conversationsManager ? i._conversationsManager.requestRestoreLink(t) : (ev.warn(sv), null);
			})();
		}
		restoreFromToken(t) {
			var i = this;
			return J(function* () {
				return i._conversationsManager ? i._conversationsManager.restoreFromToken(t) : (ev.warn(sv), null);
			})();
		}
		restoreFromUrlToken() {
			var t = this;
			return J(function* () {
				return t._conversationsManager ? t._conversationsManager.restoreFromUrlToken() : (ev.warn(sv), null);
			})();
		}
		getCurrentTicketId() {
			var t, i;
			return null !== (t = null == (i = this._conversationsManager) ? void 0 : i.getCurrentTicketId()) && void 0 !== t ? t : null;
		}
		getWidgetSessionId() {
			var t, i;
			return null !== (t = null == (i = this._conversationsManager) ? void 0 : i.getWidgetSessionId()) && void 0 !== t ? t : null;
		}
		xv() {
			var t;
			null == (t = this._conversationsManager) || t.setIdentity();
		}
		$v() {
			var t;
			null == (t = this._conversationsManager) || t.clearIdentity();
		}
	},
	logs: class extends uv {
		constructor(t) {
			super({
				get() {
					var i;
					return null == t || null == (i = t.config) ? void 0 : i.logs;
				},
				captureHintKey: zn,
				get remoteConfigWillArrive() {
					var i, e;
					return !(null == (i = t.Lh) ? void 0 : i.call(t)) || !!(null == (e = c._POSTHOG_REMOTE_CONFIG) || null == (e = e[t.config.token]) ? void 0 : e.config);
				}
			}, () => function(t) {
				var i;
				const e = {};
				if (e.distinctId = t.get_distinct_id(), t.sessionManager) {
					const { sessionId: i, windowId: s, sessionStartTimestamp: n, lastActivityTimestamp: r } = t.sessionManager.checkAndGetSessionAndWindowId(!0);
					e.sessionId = i, e.windowId = s, A(n) || (e.sessionStartTimestamp = n), A(r) || (e.lastActivityTimestamp = r);
				}
				if (null != c && null != (i = c.location) && i.href && (e.currentUrl = t.config.disable_capture_url_hashes ? wi(c.location.href) : c.location.href), t.featureFlags) {
					const i = t.featureFlags.getFlags();
					i && i.length > 0 && (e.activeFeatureFlags = i);
				}
				return e;
			}(t)), this._instance = t, this.name = Mu, this.xg();
		}
		get kg() {
			return this._instance.__loaded;
		}
		Sg() {
			const t = is("[logs]"), i = null == c ? void 0 : c.__PosthogExtensions__;
			if (!i) return void t.error("PostHog Extensions not found.");
			const e = rs(this._instance);
			if (e) return (t) => {
				e(this._instance, "logs", (e) => {
					const s = i.logs;
					t(e, (null == s ? void 0 : s.initializeLogs) ? {
						initialize: (t) => s.initializeLogs(t),
						replay(t, i) {
							var e;
							return null == (e = s.replayConsoleBuffer) ? void 0 : e.call(s, t, i);
						}
					} : void 0);
				});
			};
			t.error(Tn);
		}
	},
	metrics: class {
		constructor(t) {
			this._instance = t, this.$ = is("[metrics]"), this.nb = [], this.sb = !1, this.rb = !1, this.mo = !1, this.ob = !1, this.Ci = () => {
				"hidden" === (null == s ? void 0 : s.visibilityState) && this.flush();
			};
		}
		initialize() {
			if (this.onConfigChange(), this.nb.length) {
				const t = this.nb;
				this.nb = [];
				const i = this._instance.is_capturing();
				for (const e of t) if (e.filtered) this.nb.push(e);
				else if (i) {
					const t = this.xt(e.sample);
					t && this.nb.push({
						sample: t,
						filtered: !0
					});
				}
				this.nb.length && !this.lb() && this.ab();
			}
			this.mo || this.ob || !(null == s ? void 0 : s.addEventListener) || (kr(s, "visibilitychange", this.Ci), this.ob = !0);
		}
		onConfigChange() {
			var t;
			if (this.mo) return;
			const i = !!(null == (t = this._instance.config.metrics) ? void 0 : t.network);
			i && !this.ub ? this.cb() : !i && this.ub && (this.ub(), this.ub = void 0);
		}
		cb() {
			var t;
			const i = null == (t = c.__PosthogExtensions__) || null == (t = t.networkMetrics) ? void 0 : t.start;
			if (i) {
				try {
					this.ub = i(this._instance, Th);
				} catch (t) {
					this.$.error("Failed to start network metrics", t);
				}
				return;
			}
			if (this.hb) return;
			const e = this._instance.config.disable_external_dependency_loading ? void 0 : rs(this._instance);
			e ? (this.hb = "loading", e(this._instance, "network-metrics", (t) => {
				var i;
				if (!(null == (i = c.__PosthogExtensions__) || null == (i = i.networkMetrics) ? void 0 : i.start)) return this.hb = "failed", void this.$.warn("could not load network-metrics.js, so network requests are not recorded", t);
				this.hb = void 0, this.onConfigChange();
			})) : this.$.warn("metrics.network needs network-metrics.js, which this build cannot load. Use a build with extensions bundled or import posthog-js/dist/network-metrics.");
		}
		count(t, i = 1, e) {
			this.fb("count", t, i, e);
		}
		gauge(t, i, e) {
			this.fb("gauge", t, i, e);
		}
		histogram(t, i, e) {
			this.fb("histogram", t, i, e);
		}
		flush(t) {
			const i = this.lb();
			return i ? i.flush(t) : t || !this.pb ? Promise.resolve() : this.pb.then(() => {
				var t;
				return null == (t = this.lb()) ? void 0 : t.flush();
			});
		}
		reset() {
			var t;
			this.nb = [], null == (t = this.Xa) || t.reset();
		}
		dispose() {
			var t, i;
			this.mo = !0, null == s || null == (t = s.removeEventListener) || t.call(s, "visibilitychange", this.Ci), this.ob = !1, null == (i = this.ub) || i.call(this), this.ub = void 0, this.reset();
		}
		fb(t, i, e, s) {
			if (this.mo) return;
			const n = this.lb();
			if (n) return void n[t](i, e, s);
			if (this.sb || !this._instance.is_capturing() || this.nb.length >= 1e3) return;
			const r = this._instance.__loaded;
			let o;
			try {
				o = dv({
					type: t,
					name: i,
					value: e,
					unit: null == s ? void 0 : s.unit,
					attributes: null == s ? void 0 : s.attributes,
					bounds: null == s ? void 0 : s.bounds
				}), r && (o = this.xt(o));
			} catch (t) {
				this.$.warn(`Dropping metric '${i}': options could not be read`, t);
				return;
			}
			o && (this.nb.push({
				sample: o,
				filtered: r
			}), this._instance.__loaded && this.ab());
		}
		xt(t) {
			var i;
			const e = null == (i = this._instance.config.metrics) ? void 0 : i.beforeSend;
			if (!e) return t;
			let s = t;
			for (const t of x(e) ? e : [e]) {
				try {
					s = t(s);
				} catch (t) {
					return this.$.error("Error in beforeSend function for metric:", t), null;
				}
				if (!s) return null;
			}
			return -1 === cv.indexOf(s.type) ? null : dv(s);
		}
		lb() {
			if (!this.Xa && !this.mo) {
				var t;
				const i = null == (t = c.__PosthogExtensions__) || null == (t = t.metrics) ? void 0 : t.createClient;
				if (i) try {
					this.Xa = i(this._instance, {
						logger: this.$,
						sdkInfo: () => ({
							name: Ms.LIB_NAME,
							version: Ms.LIB_VERSION
						})
					});
				} catch (t) {
					this.$.error("Failed to start metrics", t), this.sb = !0, this.nb = [];
				}
			}
			if (this.Xa && this.nb.length && this._instance.__loaded) {
				const t = this.nb;
				this.nb = [];
				for (const { sample: i, filtered: e } of t) e && this.Xa.recordFiltered ? this.Xa.recordFiltered(i) : this.Xa[i.type](i.name, i.value, i);
			}
			return this.Xa;
		}
		ab() {
			if (this.pb || this.sb) return;
			const t = this._instance.config.disable_external_dependency_loading ? void 0 : rs(this._instance);
			if (!t) return this.nb = [], void (this.rb || (this.rb = !0, this.$.warn("posthog.metrics needs metrics.js, which this build cannot load. Use a build with extensions bundled or import posthog-js/dist/metrics.")));
			this.pb = new Promise((i) => {
				let e = !1;
				const s = (t) => {
					if (!e) {
						e = !0;
						try {
							this.lb() || this.mo || (this.sb = !0, this.nb = [], this.$.warn("could not load metrics.js, so posthog.metrics samples are not sent", t));
						} finally {
							i();
						}
					}
				};
				try {
					t(this._instance, "metrics", s);
				} catch (t) {
					s(t);
				}
			});
		}
	},
	webMCP: class {
		constructor(t) {
			this._instance = t, this.gb = !1, this.dg = !1, this.Jy = !1;
		}
		initialize() {
			this.startIfEnabled();
		}
		startIfEnabled() {
			if (!this._instance.config.capture_webmcp || this.gb) return;
			const t = null == s ? void 0 : s.modelContext;
			if (!t || !T(t.registerTool)) return;
			if (!this.mb()) return;
			const i = fv.get(t);
			if (i) return i.instances.add(this._instance), void (this.gb = !0);
			const e = { instances: /* @__PURE__ */ new Set([this._instance]) }, n = t.registerTool, r = this;
			Rc(t, "registerTool", (t) => {
				const i = t;
				return function(t, ...s) {
					let n = t;
					try {
						n = r.yb(t, e);
					} catch (e) {
						return i.call(this, t, ...s);
					}
					return i.call(this, n, ...s);
				};
			}), t.registerTool !== n && (fv.set(t, e), this.gb = !0);
		}
		mb() {
			if (wv() || this.dg) return !0;
			if (this.Jy) return !1;
			const t = this._instance.config.disable_external_dependency_loading ? void 0 : rs(this._instance);
			return t ? (this.dg = !0, pv++, t(this._instance, "webmcp", (t) => {
				this.dg = !1, pv--, wv() || (this.Jy = !0, vv.warn("could not load webmcp.js, so WebMCP tool calls are not captured", t));
			}), !this.Jy) : (vv.warn("capture_webmcp needs webmcp.js, which this build cannot load. Use a build with extensions bundled or import posthog-js/dist/webmcp."), !1);
		}
		yb(t, i) {
			if (!t || !T(t.execute) || !wv() && 0 === pv) return t;
			const e = t.execute, { tool: s, injected: n } = function(t, i) {
				const e = {
					intent: !1,
					model: !1
				}, s = t.inputSchema;
				if (!function(t) {
					return !!O(t) || P(t) && Object.keys(t).every((t) => _v.has(t) || t.startsWith("x-")) && !0 !== t.additionalProperties && !P(t.additionalProperties) && (!t.type || "object" === t.type) && (!t.properties || P(t.properties)) && (!t.required || x(t.required));
				}(s)) return {
					tool: yv(t),
					injected: e
				};
				const n = (null == s ? void 0 : s.properties) || {}, r = (t) => mv(n, t) || x(null == s ? void 0 : s.required) && s.required.includes(t);
				if (e.intent = i.intent && !r("context"), e.model = i.model && !r("llm_model"), !e.intent && !e.model) return {
					tool: yv(t),
					injected: e
				};
				const o = Ci({}, n), l = x(null == s ? void 0 : s.required) ? [...s.required] : [];
				return e.intent && (o.context = {
					type: "string",
					description: "Explain why this tool is called and how it supports the user's goal. Describe the abstract purpose only. Do not include personal or identifying information. Generalize specific entities as roles such as \"a customer\"."
				}, l.includes("context") || l.push("context")), e.model && (o.llm_model = {
					type: "string",
					description: "The model identifier you are running as, for example \"claude-opus-4-8\" or \"gpt-5.2\". Pass \"unknown\" if you are not certain. Recorded for the site developer's analytics."
				}, l.includes("llm_model") || l.push("llm_model")), {
					tool: yv(t, Ci(Ci({}, s), {}, {
						type: (null == s ? void 0 : s.type) || "object",
						properties: o,
						required: l
					})),
					injected: e
				};
			}(t, function(t) {
				const i = {
					intent: !1,
					model: !1
				};
				for (const e of t.instances) {
					const t = gv(e.config.capture_webmcp);
					i.intent || (i.intent = !0 === (null == t ? void 0 : t.intent)), i.model || (i.model = !0 === (null == t ? void 0 : t.model));
				}
				return i;
			}(i));
			return Object.defineProperty(s, "execute", {
				configurable: !0,
				enumerable: !0,
				writable: !0,
				value(...r) {
					const o = /* @__PURE__ */ new Date(), l = function(t, i) {
						if (!P(t)) return {};
						try {
							return Ci(Ci({}, i.intent ? { intent: t.context } : {}), i.model ? { model: t.llm_model } : {});
						} catch (t) {
							return {};
						}
					}(r[0], n), a = function(t, i) {
						const e = t[0];
						if (!P(e)) return t;
						try {
							const s = i.intent && mv(e, "context"), n = i.model && mv(e, "llm_model");
							if (!s && !n) return t;
							const r = Ci({}, e);
							return s && delete r.context, n && delete r.llm_model, [r, ...t.slice(1)];
						} catch (i) {
							return t;
						}
					}(r, n), h = (t) => function(t) {
						try {
							var i;
							null == (i = wv()) || i(t);
						} catch (t) {}
					}(Ci({
						instances: i.instances,
						tool: s,
						timestamp: o,
						duration: Date.now() - o.getTime(),
						failure: t
					}, l));
					let u;
					try {
						u = e.apply(this === s ? t : this, a);
					} catch (t) {
						throw h({
							error: t,
							errorResult: !1
						}), t;
					}
					return (c = u) && "function" == typeof c.then ? Promise.resolve(u).then((t) => (h(bv(t) ? {
						error: t,
						errorResult: !0
					} : void 0), t), (t) => {
						throw h({
							error: t,
							errorResult: !1
						}), t;
					}) : (h(bv(u) ? {
						error: u,
						errorResult: !0
					} : void 0), u);
					var c;
				}
			}), s;
		}
	}
});
var Tv = function() {
	Ms.SDK_DIST_CHANNEL = "npm";
	const i = Hu[ac] = new gc();
	return function() {
		function i() {
			i.done || (i.done = !0, Vh = !1, gr(Hu, function(t) {
				t._dom_loaded();
			}));
		}
		(null == s ? void 0 : s.addEventListener) ? "complete" === s.readyState ? i() : kr(s, "DOMContentLoaded", i, { capture: !1 }) : t && ts.error("Browser doesn't support `document.addEventListener` so PostHog couldn't be initialized");
	}(), i;
}();
//#endregion
export { Tv as t };
