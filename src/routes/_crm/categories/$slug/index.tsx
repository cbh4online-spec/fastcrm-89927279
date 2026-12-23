import { createFileRoute } from "@tanstack/react-router";
import { CategoryDetailPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <CategoryDetailPage />
  );
}

export const Route = createFileRoute("/_crm/categories/$slug/")({
  component: RouteComponent,
});
