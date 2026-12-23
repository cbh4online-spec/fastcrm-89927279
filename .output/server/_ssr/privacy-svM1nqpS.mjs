import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as PageSkeleton } from "./PageSkeleton-BM11K8aP.mjs";
import { t as LegalPageLayout } from "./LegalPageLayout-D7n_-lBJ.mjs";
import { n as usePublicLegalPage, t as DEFAULT_LEGAL_PAGES } from "./legalPageDefaults-rOI7YIAN.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/privacy-svM1nqpS.js
var import_jsx_runtime = require_jsx_runtime();
function PrivacyPolicyPage() {
	const { page, isLoading } = usePublicLegalPage("legal_page_privacy", DEFAULT_LEGAL_PAGES.legal_page_privacy);
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageSkeleton, {});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LegalPageLayout, {
		title: page.title,
		description: page.description,
		lastUpdated: page.lastUpdated,
		children: page.sections.map((section, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "text-xl font-semibold mb-3",
			children: section.title
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "prose prose-sm max-w-none dark:prose-invert text-muted-foreground leading-relaxed",
			dangerouslySetInnerHTML: { __html: section.content }
		})] }, index))
	});
}
function RouteComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrivacyPolicyPage, {});
}
//#endregion
export { RouteComponent as component };
