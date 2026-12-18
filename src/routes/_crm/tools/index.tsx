import { createFileRoute } from "@tanstack/react-router";
import { ToolsListPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <ToolsListPage />
  );
}

export const Route = createFileRoute("/_crm/tools/")({
  component: RouteComponent,
});
