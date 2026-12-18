import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreSettingsPage = lazy(() => import("@/pages/StoreSettingsPage"));

function RouteComponent() {
  return (
    <StoreSettingsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-settings/")({
  component: RouteComponent,
});
