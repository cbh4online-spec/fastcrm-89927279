import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CheckoutPage = lazy(() => import("@/pages/checkout/CheckoutPage"));

function RouteComponent() {
  return (
    <CheckoutPage />
  );
}

export const Route = createFileRoute("/checkout/$funnelSlug/")({
  component: RouteComponent,
});
