import { createFileRoute } from "@tanstack/react-router";
import { BlogPostPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <BlogPostPage />
  );
}

export const Route = createFileRoute("/_crm/blog/$slug/")({
  component: RouteComponent,
});
