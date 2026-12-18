import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Invoices = lazy(() => import("@/pages/Invoices"));

function RouteComponent() {
  return (
    <Invoices />
  );
}

export const Route = createFileRoute("/_crm/dashboard/invoices/")({
  component: RouteComponent,
});
