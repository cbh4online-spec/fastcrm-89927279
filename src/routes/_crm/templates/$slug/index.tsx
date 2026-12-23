import { createFileRoute } from "@tanstack/react-router";
import { TemplateDetailPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <TemplateDetailPage />
  );
}

export const Route = createFileRoute("/_crm/templates/$slug/")({
  component: RouteComponent,
});
