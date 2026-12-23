import { createFileRoute } from "@tanstack/react-router";
import { GlossaryTermPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <GlossaryTermPage />
  );
}

export const Route = createFileRoute("/_crm/glossary/$slug/")({
  component: RouteComponent,
});
