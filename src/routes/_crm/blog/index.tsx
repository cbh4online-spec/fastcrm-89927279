import { createFileRoute } from "@tanstack/react-router";
import { BlogListPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <BlogListPage />
  );
}

export const Route = createFileRoute("/_crm/blog/")({
  component: RouteComponent,
});
