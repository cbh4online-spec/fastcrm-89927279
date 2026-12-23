import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "./react.mjs";
import { t as W } from "./@elevenlabs/client~retainers-DW8dGHyj~recovery-metrics-D6fAlYE9~projects-BWz364t-~off~c32eax0t+[...].mjs";
//#region node_modules/@elevenlabs/react/dist/lib.modern.js
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function u() {
	return u = Object.assign ? Object.assign.bind() : function(n) {
		for (var e = 1; e < arguments.length; e++) {
			var r = arguments[e];
			for (var o in r) ({}).hasOwnProperty.call(r, o) && (n[o] = r[o]);
		}
		return n;
	}, u.apply(null, arguments);
}
var s = [
	"micMuted",
	"volume",
	"serverLocation"
];
function c(n = "us") {
	switch (n) {
		case "eu-residency":
		case "in-residency":
		case "us":
		case "global": return n;
		default: return console.warn(`[ConversationalAI] Invalid server-location: ${n}. Defaulting to "us"`), "us";
	}
}
function d(n) {
	return {
		us: "wss://api.elevenlabs.io",
		"eu-residency": "wss://api.eu.residency.elevenlabs.io",
		"in-residency": "wss://api.in.residency.elevenlabs.io",
		global: "wss://api.elevenlabs.io"
	}[n];
}
function v(n) {
	return {
		us: "wss://livekit.rtc.elevenlabs.io",
		"eu-residency": "wss://livekit.rtc.eu.residency.elevenlabs.io",
		"in-residency": "wss://livekit.rtc.in.residency.elevenlabs.io",
		global: "wss://livekit.rtc.elevenlabs.io"
	}[n];
}
function m(o = {}) {
	const { micMuted: t, volume: l, serverLocation: a } = o, m = function(n, e) {
		if (null == n) return {};
		var r = {};
		for (var o in n) if ({}.hasOwnProperty.call(n, o)) {
			if (-1 !== e.indexOf(o)) continue;
			r[o] = n[o];
		}
		return r;
	}(o, s), g = (0, import_react.useRef)(null), p = (0, import_react.useRef)(null), T = (0, import_react.useRef)(!1), [h, C] = (0, import_react.useState)("disconnected"), [S, E] = (0, import_react.useState)(!1), [M, I] = (0, import_react.useState)("listening"), D = (0, import_react.useRef)(t), w = (0, import_react.useRef)(l);
	return D.current = t, w.current = l, (0, import_react.useEffect)(() => {
		var n;
		void 0 !== t && (null == g || null == (n = g.current) || n.setMicMuted(t));
	}, [t]), (0, import_react.useEffect)(() => {
		var n;
		void 0 !== l && (null == g || null == (n = g.current) || n.setVolume({ volume: l }));
	}, [l]), (0, import_react.useEffect)(() => () => {
		var n;
		T.current = !0, p.current ? p.current.then((n) => n.endSession()) : null == (n = g.current) || n.endSession();
	}, []), {
		startSession: async (n) => {
			var e;
			if (null != (e = g.current) && e.isOpen()) return g.current.getId();
			if (p.current) return (await p.current).getId();
			T.current = !1;
			try {
				var r, o, t, l, s, h, S, M, A, R;
				const e = c((null == n ? void 0 : n.serverLocation) || a), b = d(e), y = v(e);
				if (p.current = W.startSession(u({}, null != m ? m : {}, null != n ? n : {}, {
					origin: b,
					livekitUrl: (null == n ? void 0 : n.livekitUrl) || (null == m ? void 0 : m.livekitUrl) || y,
					overrides: u({}, null != (r = null == m ? void 0 : m.overrides) ? r : {}, null != (o = null == n ? void 0 : n.overrides) ? o : {}, { client: u({}, null != (t = null == m || null == (l = m.overrides) ? void 0 : l.client) ? t : {}, null != (s = null == n || null == (h = n.overrides) ? void 0 : h.client) ? s : {}, {
						source: (null == n || null == (S = n.overrides) || null == (S = S.client) ? void 0 : S.source) || (null == m || null == (M = m.overrides) || null == (M = M.client) ? void 0 : M.source) || "react_sdk",
						version: (null == n || null == (A = n.overrides) || null == (A = A.client) ? void 0 : A.version) || (null == m || null == (R = m.overrides) || null == (R = R.client) ? void 0 : R.version) || "0.13.1"
					}) }),
					onConnect: (null == n ? void 0 : n.onConnect) || (null == m ? void 0 : m.onConnect),
					onDisconnect: (null == n ? void 0 : n.onDisconnect) || (null == m ? void 0 : m.onDisconnect),
					onError: (null == n ? void 0 : n.onError) || (null == m ? void 0 : m.onError),
					onMessage: (null == n ? void 0 : n.onMessage) || (null == m ? void 0 : m.onMessage),
					onAudio: (null == n ? void 0 : n.onAudio) || (null == m ? void 0 : m.onAudio),
					onDebug: (null == n ? void 0 : n.onDebug) || (null == m ? void 0 : m.onDebug),
					onUnhandledClientToolCall: (null == n ? void 0 : n.onUnhandledClientToolCall) || (null == m ? void 0 : m.onUnhandledClientToolCall),
					onVadScore: (null == n ? void 0 : n.onVadScore) || (null == m ? void 0 : m.onVadScore),
					onInterruption: (null == n ? void 0 : n.onInterruption) || (null == m ? void 0 : m.onInterruption),
					onAgentToolRequest: (null == n ? void 0 : n.onAgentToolRequest) || (null == m ? void 0 : m.onAgentToolRequest),
					onAgentToolResponse: (null == n ? void 0 : n.onAgentToolResponse) || (null == m ? void 0 : m.onAgentToolResponse),
					onConversationMetadata: (null == n ? void 0 : n.onConversationMetadata) || (null == m ? void 0 : m.onConversationMetadata),
					onMCPToolCall: (null == n ? void 0 : n.onMCPToolCall) || (null == m ? void 0 : m.onMCPToolCall),
					onMCPConnectionStatus: (null == n ? void 0 : n.onMCPConnectionStatus) || (null == m ? void 0 : m.onMCPConnectionStatus),
					onAsrInitiationMetadata: (null == n ? void 0 : n.onAsrInitiationMetadata) || (null == m ? void 0 : m.onAsrInitiationMetadata),
					onAgentChatResponsePart: (null == n ? void 0 : n.onAgentChatResponsePart) || (null == m ? void 0 : m.onAgentChatResponsePart),
					onAudioAlignment: (null == n ? void 0 : n.onAudioAlignment) || (null == m ? void 0 : m.onAudioAlignment),
					onModeChange: ({ mode: e }) => {
						var r;
						I(e), null == (r = (null == n ? void 0 : n.onModeChange) || (null == m ? void 0 : m.onModeChange)) || r({ mode: e });
					},
					onStatusChange: ({ status: e }) => {
						var r;
						C(e), null == (r = (null == n ? void 0 : n.onStatusChange) || (null == m ? void 0 : m.onStatusChange)) || r({ status: e });
					},
					onCanSendFeedbackChange: ({ canSendFeedback: e }) => {
						var r;
						E(e), null == (r = (null == n ? void 0 : n.onCanSendFeedbackChange) || (null == m ? void 0 : m.onCanSendFeedbackChange)) || r({ canSendFeedback: e });
					}
				})), g.current = await p.current, T.current) throw await g.current.endSession(), g.current = null, p.current = null, /* @__PURE__ */ new Error("Session cancelled during connection");
				return void 0 !== D.current && g.current.setMicMuted(D.current), void 0 !== w.current && g.current.setVolume({ volume: w.current }), g.current.getId();
			} finally {
				p.current = null;
			}
		},
		endSession: async () => {
			T.current = !0;
			const n = p.current, e = g.current;
			if (g.current = null, n) await (await n).endSession();
			else await (null == e ? void 0 : e.endSession());
		},
		setVolume: ({ volume: n }) => {
			var e;
			null == (e = g.current) || e.setVolume({ volume: n });
		},
		getInputByteFrequencyData: () => {
			var n;
			return null == (n = g.current) ? void 0 : n.getInputByteFrequencyData();
		},
		getOutputByteFrequencyData: () => {
			var n;
			return null == (n = g.current) ? void 0 : n.getOutputByteFrequencyData();
		},
		getInputVolume: () => {
			var n, e;
			return null != (n = null == (e = g.current) ? void 0 : e.getInputVolume()) ? n : 0;
		},
		getOutputVolume: () => {
			var n, e;
			return null != (n = null == (e = g.current) ? void 0 : e.getOutputVolume()) ? n : 0;
		},
		sendFeedback: (n) => {
			var e;
			null == (e = g.current) || e.sendFeedback(n);
		},
		getId: () => {
			var n;
			return null == (n = g.current) ? void 0 : n.getId();
		},
		sendContextualUpdate: (n) => {
			var e;
			null == (e = g.current) || e.sendContextualUpdate(n);
		},
		sendUserMessage: (n) => {
			var e;
			null == (e = g.current) || e.sendUserMessage(n);
		},
		sendUserActivity: () => {
			var n;
			null == (n = g.current) || n.sendUserActivity();
		},
		sendMCPToolApprovalResult: (n, e) => {
			var r;
			null == (r = g.current) || r.sendMCPToolApprovalResult(n, e);
		},
		changeInputDevice: async (n) => {
			if (g.current && "changeInputDevice" in g.current) return await g.current.changeInputDevice(n);
			throw new Error("Device switching is only available for voice conversations");
		},
		changeOutputDevice: async (n) => {
			if (g.current && "changeOutputDevice" in g.current) return await g.current.changeOutputDevice(n);
			throw new Error("Device switching is only available for voice conversations");
		},
		status: h,
		canSendFeedback: S,
		micMuted: t,
		isSpeaking: "speaking" === M
	};
}
//#endregion
export { m as t };
