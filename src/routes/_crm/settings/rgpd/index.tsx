import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const GDPRBackofficePage = lazy(() => import("@/modules/growth-seo/pages/GDPRBackofficePage"));

function RouteComponent() {
  return (
    <GDPRBackofficePage />
  );
}

export const Route = createFileRoute("/_crm/settings/rgpd/")({
  component: RouteComponent,
});
