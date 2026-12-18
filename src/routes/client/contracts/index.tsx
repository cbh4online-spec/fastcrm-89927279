import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientContractsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientContractsPage")));

function RouteComponent() {
  return (
    <ClientContractsPage />
  );
}

export const Route = createFileRoute("/client/contracts/")({
  component: RouteComponent,
});
