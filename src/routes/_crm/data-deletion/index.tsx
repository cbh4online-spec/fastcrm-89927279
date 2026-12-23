import { createFileRoute } from "@tanstack/react-router";
import { DataDeletionPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <DataDeletionPage />
  );
}

export const Route = createFileRoute("/_crm/data-deletion/")({
  component: RouteComponent,
});
