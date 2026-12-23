import { createFileRoute } from "@tanstack/react-router";
import { KeywordsListPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <KeywordsListPage />
  );
}

export const Route = createFileRoute("/_crm/keywords/")({
  component: RouteComponent,
});
