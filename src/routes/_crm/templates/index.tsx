import { createFileRoute } from "@tanstack/react-router";
import { TemplatesListPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <TemplatesListPage />
  );
}

export const Route = createFileRoute("/_crm/templates/")({
  component: RouteComponent,
});
