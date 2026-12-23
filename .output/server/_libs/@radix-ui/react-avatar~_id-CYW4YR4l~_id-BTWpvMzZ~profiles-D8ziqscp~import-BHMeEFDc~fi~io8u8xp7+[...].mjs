import { o as __toESM } from "../../_runtime.mjs";
import { t as require_react } from "../react.mjs";
import { a as useLayoutEffect2 } from "./react-accordion~_id-CYW4YR4l~_id-BTWpvMzZ~profiles-D8ziqscp~import-BHMeEFDc~eodlh3e3+[...].mjs";
//#region node_modules/@radix-ui/react-use-callback-ref/dist/index.mjs
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", {
	value,
	configurable: true
});
var useReactInsertionEffect = import_react[" useInsertionEffect ".trim().toString()];
function useCallbackRef(callback) {
	const callbackRef = import_react.useRef(callback);
	if (typeof useReactInsertionEffect === "function") useReactInsertionEffect(() => {
		callbackRef.current = callback;
	});
	else useLayoutEffect2(() => {
		callbackRef.current = callback;
	});
	return import_react.useMemo(() => ((...args) => callbackRef.current?.(...args)), []);
}
__name(useCallbackRef, "useCallbackRef");
//#endregion
export { useCallbackRef as t };
