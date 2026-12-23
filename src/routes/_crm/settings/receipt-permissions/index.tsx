import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ReceiptPermissionsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/settings/ReceiptPermissionsPage")));

function RouteComponent() {
  return (
    <ReceiptPermissionsPage />
  );
}

export const Route = createFileRoute("/_crm/settings/receipt-permissions/")({
  component: RouteComponent,
});
