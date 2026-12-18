import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const EbooksPage = lazy(() => import("@/pages/EbooksPage"));

function RouteComponent() {
  return (
    <EbooksPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ebooks/")({
  component: RouteComponent,
});
