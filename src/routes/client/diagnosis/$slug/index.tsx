import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientDiagnosisDetailPage = lazy(() => import("@/pages/client/ClientDiagnosisDetailPage"));

function RouteComponent() {
  return (
    <ClientDiagnosisDetailPage />
  );
}

export const Route = createFileRoute("/client/diagnosis/$slug/")({
  component: RouteComponent,
});
