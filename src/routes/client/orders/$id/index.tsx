import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientOrderDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientOrderDetailPage")));

function RouteComponent() {
  return (
    <ClientOrderDetailPage />
  );
}

export const Route = createFileRoute("/client/orders/$id/")({
  component: RouteComponent,
});
