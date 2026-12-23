import { createFileRoute } from "@tanstack/react-router";
import { GuidesListPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <GuidesListPage />
  );
}

export const Route = createFileRoute("/_crm/guides/")({
  component: RouteComponent,
});
