import { createFileRoute } from "@tanstack/react-router";
import { GlossaryListPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <GlossaryListPage />
  );
}

export const Route = createFileRoute("/_crm/glossary/")({
  component: RouteComponent,
});
