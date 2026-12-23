import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CheckoutPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/checkout/CheckoutPage")));

function RouteComponent() {
  return (
    <CheckoutPage />
  );
}

export const Route = createFileRoute("/checkout/$funnelSlug/")({
  component: RouteComponent,
});
