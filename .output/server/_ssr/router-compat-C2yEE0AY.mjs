import { o as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { o as useRouter } from "../_libs/@tanstack/react-router~server-CjQQnes2~router-o0t_-tPG~_id-CY_VH2KC~_id-BfNhHtyT~_id-~j6ftar7h+[...].mjs";
import { i as useParams, n as useLinkProps, r as useNavigate } from "../_libs/@tanstack/react-router~router-o0t_-tPG~_id-CY_VH2KC~_id-BfNhHtyT~_id-CYW4YR4l~_id-BTW~hp0e2soz+[...].mjs";
import { n as Outlet } from "../_libs/@tanstack/react-router~server-CjQQnes2~_id-CY_VH2KC~_id-BfNhHtyT~_id-CYW4YR4l~_id-BTW~cftwth84+[...].mjs";
import { t as useLocation } from "../_libs/tanstack__react-router.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/router-compat-C2yEE0AY.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/**
* Router-compat shim — bridges React Router v6 call sites to
* @tanstack/react-router without hand-rewriting every component.
*/
function parseTo(to) {
	const [beforeHash = "", hashStr] = (to ?? "").split("#");
	const [pathname, searchStr] = beforeHash.split("?");
	return {
		pathname: pathname || ".",
		...searchStr ? { search: Object.fromEntries(new URLSearchParams(searchStr)) } : {},
		...hashStr ? { hash: hashStr } : {}
	};
}
function useNavigate$1() {
	const tsNav = useNavigate();
	const router = useRouter();
	return (0, import_react.useCallback)((to, options) => {
		if (typeof to === "number") {
			router.history.go(to);
			return;
		}
		const { pathname, search, hash } = parseTo(to);
		tsNav({
			to: pathname,
			...search ? { search } : {},
			...hash ? { hash } : {},
			...options?.state !== void 0 ? { state: options.state } : {},
			...options?.replace !== void 0 ? { replace: options.replace } : {}
		});
	}, [tsNav, router]);
}
function useLocation$1() {
	const loc = useLocation();
	return (0, import_react.useMemo)(() => ({
		pathname: loc.pathname,
		search: loc.searchStr ? `?${loc.searchStr}` : "",
		hash: loc.hash ?? "",
		state: loc.state ?? null,
		key: loc.pathname + (loc.searchStr ?? "")
	}), [
		loc.pathname,
		loc.searchStr,
		loc.hash,
		loc.state
	]);
}
function useParams$1() {
	return useParams({ strict: false });
}
function useSearchParams() {
	const loc = useLocation();
	const nav = useNavigate();
	const router = useRouter();
	return [(0, import_react.useMemo)(() => new URLSearchParams(loc.searchStr ?? ""), [loc.searchStr]), (0, import_react.useCallback)((init, opts) => {
		const live = router.state.location;
		const current = new URLSearchParams(live.searchStr ?? "");
		const next = typeof init === "function" ? init(current) : init instanceof URLSearchParams ? init : new URLSearchParams(init);
		const searchObj = {};
		next.forEach((v, k) => {
			searchObj[k] = v;
		});
		nav({
			to: live.pathname,
			search: searchObj,
			...opts?.replace !== void 0 ? { replace: opts.replace } : {}
		});
	}, [nav, router])];
}
var Link$1 = (0, import_react.forwardRef)(function Link({ to, replace, state, children, "aria-current": ariaCurrent, ...rest }, ref) {
	const { pathname, search, hash } = parseTo(to);
	const { "aria-current": _ariaCurrent, "data-status": _dataStatus, ...anchorProps } = useLinkProps({
		to: pathname,
		activeProps: {},
		...search ? { search } : {},
		...hash ? { hash } : {},
		...replace !== void 0 ? { replace } : {},
		...state !== void 0 ? { state } : {},
		...rest
	}, ref);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
		...anchorProps,
		...ariaCurrent !== void 0 ? { "aria-current": ariaCurrent } : {},
		children
	});
});
function Navigate({ to, replace, state }) {
	const navigate = useNavigate$1();
	const navigatedTo = (0, import_react.useRef)(null);
	(0, import_react.useLayoutEffect)(() => {
		if (navigatedTo.current === to) return;
		navigatedTo.current = to;
		navigate(to, {
			...replace !== void 0 ? { replace } : {},
			...state !== void 0 ? { state } : {}
		});
	}, [
		to,
		replace,
		state,
		navigate
	]);
	return null;
}
var Outlet$1 = Outlet;
var NavLink = (0, import_react.forwardRef)(function NavLink({ to, end = false, caseSensitive = false, className, style, children, "aria-current": ariaCurrent = "page", ...rest }, ref) {
	const router = useRouter();
	let current = useLocation().pathname;
	let target = router.buildLocation({ to: parseTo(to).pathname }).pathname;
	if (!caseSensitive) {
		current = current.toLowerCase();
		target = target.toLowerCase();
	}
	const endSlash = target !== "/" && target.endsWith("/") ? target.length - 1 : target.length;
	const isActive = current === target || !end && current.startsWith(target) && current.charAt(endSlash) === "/";
	const renderProps = {
		isActive,
		isPending: false
	};
	const resolvedClassName = typeof className === "function" ? className(renderProps) : [className, isActive ? "active" : null].filter(Boolean).join(" ") || void 0;
	const resolvedStyle = typeof style === "function" ? style(renderProps) : style;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link$1, {
		ref,
		to,
		...resolvedClassName ? { className: resolvedClassName } : {},
		...resolvedStyle ? { style: resolvedStyle } : {},
		...isActive ? { "aria-current": ariaCurrent } : {},
		...rest,
		children: typeof children === "function" ? children(renderProps) : children
	});
});
//#endregion
export { useLocation$1 as a, useSearchParams as c, Outlet$1 as i, NavLink as n, useNavigate$1 as o, Navigate as r, useParams$1 as s, Link$1 as t };
