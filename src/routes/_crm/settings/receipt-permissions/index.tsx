import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ReceiptPermissionsPage = lazy(() => import("@/pages/settings/ReceiptPermissionsPage"));

function RouteComponent() {
  return (
    <ReceiptPermissionsPage />
  );
}

export const Route = createFileRoute("/_crm/settings/receipt-permissions/")({
  component: RouteComponent,
});
