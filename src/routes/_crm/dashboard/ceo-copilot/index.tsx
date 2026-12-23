import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CEOCopilotPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/CEOCopilotPage")));

function RouteComponent() {
  return (
    <CEOCopilotPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ceo-copilot/")({
  component: RouteComponent,
});
