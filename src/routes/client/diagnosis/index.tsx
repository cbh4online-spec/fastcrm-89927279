import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientDiagnosisPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientDiagnosisPage")));

function RouteComponent() {
  return (
    <ClientDiagnosisPage />
  );
}

export const Route = createFileRoute("/client/diagnosis/")({
  component: RouteComponent,
});
