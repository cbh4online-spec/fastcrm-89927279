import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreSettingsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StoreSettingsPage")));

function RouteComponent() {
  return (
    <StoreSettingsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-settings/")({
  component: RouteComponent,
});
