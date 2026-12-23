import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PitchExchangeRatesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/PitchExchangeRatesPage")));

function RouteComponent() {
  return (
    <PitchExchangeRatesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/pitch/exchange-rates/")({
  component: RouteComponent,
});
