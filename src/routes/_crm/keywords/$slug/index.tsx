import { createFileRoute } from "@tanstack/react-router";
import { KeywordDetailPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <KeywordDetailPage />
  );
}

export const Route = createFileRoute("/_crm/keywords/$slug/")({
  component: RouteComponent,
});
