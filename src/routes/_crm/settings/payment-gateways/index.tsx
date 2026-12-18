import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PaymentGatewaysPage = lazy(() => import("@/pages/settings/PaymentGatewaysPage"));

function RouteComponent() {
  return (
    <PaymentGatewaysPage />
  );
}

export const Route = createFileRoute("/_crm/settings/payment-gateways/")({
  component: RouteComponent,
});
