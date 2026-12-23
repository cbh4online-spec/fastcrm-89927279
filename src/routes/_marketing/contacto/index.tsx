import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MarketingContactPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/marketing/pages/MarketingContactPage")));

function RouteComponent() {
  return (
    <MarketingContactPage />
  );
}

export const Route = createFileRoute("/_marketing/contacto/")({
  component: RouteComponent,
});
