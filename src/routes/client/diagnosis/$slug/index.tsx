import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientDiagnosisDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientDiagnosisDetailPage")));

function RouteComponent() {
  return (
    <ClientDiagnosisDetailPage />
  );
}

export const Route = createFileRoute("/client/diagnosis/$slug/")({
  component: RouteComponent,
});
