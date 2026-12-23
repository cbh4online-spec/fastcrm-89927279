import { createFileRoute } from "@tanstack/react-router";
import { ToolDetailPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <ToolDetailPage />
  );
}

export const Route = createFileRoute("/_crm/tools/$slug/")({
  component: RouteComponent,
});
