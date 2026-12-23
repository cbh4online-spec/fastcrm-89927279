import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientApprovalsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientApprovalsPage")));

function RouteComponent() {
  return (
    <ClientApprovalsPage />
  );
}

export const Route = createFileRoute("/client/approvals/")({
  component: RouteComponent,
});
