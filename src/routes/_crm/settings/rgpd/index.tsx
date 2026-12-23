import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const GDPRBackofficePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/modules/growth-seo/pages/GDPRBackofficePage")));

function RouteComponent() {
  return (
    <GDPRBackofficePage />
  );
}

export const Route = createFileRoute("/_crm/settings/rgpd/")({
  component: RouteComponent,
});
