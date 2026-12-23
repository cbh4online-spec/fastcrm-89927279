import { createFileRoute } from "@tanstack/react-router";
import { TermsOfUsePage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <TermsOfUsePage />
  );
}

export const Route = createFileRoute("/_crm/terms/")({
  component: RouteComponent,
});
