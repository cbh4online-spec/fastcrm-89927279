import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PublicInvoicePayPage = lazy(() => import("@/pages/public/PublicInvoicePayPage"));

function RouteComponent() {
  return (
    <PublicInvoicePayPage />
  );
}

export const Route = createFileRoute("/pay/invoice/$token/")({
  component: RouteComponent,
});
