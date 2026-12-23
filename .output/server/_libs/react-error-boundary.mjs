import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "./react.mjs";
//#region node_modules/react-error-boundary/dist/react-error-boundary.js
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var h = (0, import_react.createContext)(null);
function m({ children: r, didCatch: e, error: t, resetErrorBoundary: o }) {
	const n = (0, import_react.useMemo)(() => ({
		didCatch: e,
		error: t,
		resetErrorBoundary: o
	}), [
		e,
		t,
		o
	]);
	return (0, import_react.createElement)(h.Provider, { value: n }, r);
}
var c = {
	didCatch: !1,
	error: null
};
var C = class extends import_react.Component {
	constructor(e) {
		super(e), this.resetErrorBoundary = this.resetErrorBoundary.bind(this), this.state = c;
	}
	static getDerivedStateFromError(e) {
		return {
			didCatch: !0,
			error: e
		};
	}
	resetErrorBoundary(...e) {
		const { didCatch: t } = this.state;
		t && (this.props.onReset?.({
			args: e,
			reason: "imperative-api"
		}), this.setState(c));
	}
	componentDidCatch(e, t) {
		this.props.onError?.(e, t);
	}
	componentDidUpdate(e, t) {
		const { didCatch: o } = this.state, { resetKeys: n } = this.props;
		o && t.didCatch && g(e.resetKeys, n) && (this.props.onReset?.({
			next: n,
			prev: e.resetKeys,
			reason: "keys"
		}), this.setState(c));
	}
	render() {
		const { children: e, fallbackRender: t, FallbackComponent: o, fallback: n } = this.props, { didCatch: s, error: a } = this.state;
		let d = e;
		if (s) {
			const u = {
				error: a,
				resetErrorBoundary: this.resetErrorBoundary
			};
			if (typeof t == "function") d = t(u);
			else if (o) d = (0, import_react.createElement)(o, u);
			else if ("fallback" in this.props) d = n;
			else throw a;
		}
		return (0, import_react.createElement)(m, {
			didCatch: s,
			error: a,
			resetErrorBoundary: this.resetErrorBoundary
		}, d);
	}
};
function g(r = [], e = []) {
	if (r.length !== e.length) return !0;
	for (let t = 0; t < r.length; t++) if (!Object.is(r[t], e[t])) return !0;
	return !1;
}
//#endregion
export { C as t };
