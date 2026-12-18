import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MarketingContactPage = lazy(() => import("@/marketing/pages/MarketingContactPage"));

function RouteComponent() {
  return (
    <MarketingContactPage />
  );
}

export const Route = createFileRoute("/_marketing/contacto/")({
  component: RouteComponent,
});
