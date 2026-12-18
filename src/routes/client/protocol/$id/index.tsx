import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientProtocolDetailPage = lazy(() => import("@/pages/client/ClientProtocolDetailPage"));

function RouteComponent() {
  return (
    <ClientProtocolDetailPage />
  );
}

export const Route = createFileRoute("/client/protocol/$id/")({
  component: RouteComponent,
});
