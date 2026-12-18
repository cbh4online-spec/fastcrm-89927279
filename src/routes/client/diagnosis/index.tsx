import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientDiagnosisPage = lazy(() => import("@/pages/client/ClientDiagnosisPage"));

function RouteComponent() {
  return (
    <ClientDiagnosisPage />
  );
}

export const Route = createFileRoute("/client/diagnosis/")({
  component: RouteComponent,
});
