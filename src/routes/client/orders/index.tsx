import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientOrdersPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientOrdersPage")));

function RouteComponent() {
  return (
    <ClientOrdersPage />
  );
}

export const Route = createFileRoute("/client/orders/")({
  component: RouteComponent,
});
