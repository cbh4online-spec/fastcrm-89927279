import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientApprovalsPage = lazy(() => import("@/pages/client/ClientApprovalsPage"));

function RouteComponent() {
  return (
    <ClientApprovalsPage />
  );
}

export const Route = createFileRoute("/client/approvals/")({
  component: RouteComponent,
});
