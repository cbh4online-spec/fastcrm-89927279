import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const EbookTemplatesAdminPage = lazy(() => import("@/pages/EbookTemplatesAdminPage"));

function RouteComponent() {
  return (
    <EbookTemplatesAdminPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ebooks/templates/admin/")({
  component: RouteComponent,
});
