import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientWorkPage = lazy(() => import("@/pages/client/ClientWorkPage"));

function RouteComponent() {
  return (
    <ClientWorkPage />
  );
}

export const Route = createFileRoute("/client/work/")({
  component: RouteComponent,
});
