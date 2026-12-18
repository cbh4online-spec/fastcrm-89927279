import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const GoogleLocalProspecting = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/GoogleLocalProspecting")));

function RouteComponent() {
  return (
    <GoogleLocalProspecting />
  );
}

export const Route = createFileRoute("/_crm/dashboard/prospecting/google-local/")({
  component: RouteComponent,
});
