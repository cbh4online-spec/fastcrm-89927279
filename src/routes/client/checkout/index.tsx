import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientCheckoutPage = lazy(() => import("@/pages/client/ClientCheckoutPage"));

function RouteComponent() {
  return (
    <ClientCheckoutPage />
  );
}

export const Route = createFileRoute("/client/checkout/")({
  component: RouteComponent,
});
