import { createFileRoute } from "@tanstack/react-router";
import { ComparePage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <ComparePage />
  );
}

export const Route = createFileRoute("/_crm/compare/$slug/")({
  component: RouteComponent,
});
