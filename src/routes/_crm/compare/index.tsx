import { createFileRoute } from "@tanstack/react-router";
import { CompareListPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <CompareListPage />
  );
}

export const Route = createFileRoute("/_crm/compare/")({
  component: RouteComponent,
});
