import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PaymentGatewaysPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/settings/PaymentGatewaysPage")));

function RouteComponent() {
  return (
    <PaymentGatewaysPage />
  );
}

export const Route = createFileRoute("/_crm/settings/payment-gateways/")({
  component: RouteComponent,
});
