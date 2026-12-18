import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const IMOAIPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/IMOAIPage")));

function RouteComponent() {
  return (
    <IMOAIPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/imo-ai/")({
  component: RouteComponent,
});
