import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientDashboardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientDashboardPage")));

function RouteComponent() {
  return (
    <ClientDashboardPage />
  );
}

export const Route = createFileRoute("/client/dashboard/")({
  component: RouteComponent,
});
