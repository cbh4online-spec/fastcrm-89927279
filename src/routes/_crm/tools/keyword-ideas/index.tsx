import { createFileRoute } from "@tanstack/react-router";
import { KeywordIdeasToolPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <KeywordIdeasToolPage />
  );
}

export const Route = createFileRoute("/_crm/tools/keyword-ideas/")({
  component: RouteComponent,
});
