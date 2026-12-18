import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ThankYouPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/checkout/ThankYouPage")));

function RouteComponent() {
  return (
    <ThankYouPage />
  );
}

export const Route = createFileRoute("/checkout/$funnelSlug/thank-you/")({
  component: RouteComponent,
});
