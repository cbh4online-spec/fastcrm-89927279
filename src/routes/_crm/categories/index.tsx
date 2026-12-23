import { createFileRoute } from "@tanstack/react-router";
import { CategoriesListPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <CategoriesListPage />
  );
}

export const Route = createFileRoute("/_crm/categories/")({
  component: RouteComponent,
});
