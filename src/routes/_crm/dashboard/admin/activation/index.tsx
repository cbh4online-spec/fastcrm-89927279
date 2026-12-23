import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ActivationAdminPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ActivationAdminPage")));

function RouteComponent() {
  return (
    <ActivationAdminPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/admin/activation/")({
  component: RouteComponent,
});
