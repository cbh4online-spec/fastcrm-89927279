import { createFileRoute } from "@tanstack/react-router";
import { GuidePage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <GuidePage />
  );
}

export const Route = createFileRoute("/_crm/guides/$slug/")({
  component: RouteComponent,
});
