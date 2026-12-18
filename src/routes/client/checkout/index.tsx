import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientCheckoutPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientCheckoutPage")));

function RouteComponent() {
  return (
    <ClientCheckoutPage />
  );
}

export const Route = createFileRoute("/client/checkout/")({
  component: RouteComponent,
});
