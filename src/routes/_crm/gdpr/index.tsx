import { createFileRoute } from "@tanstack/react-router";
import { GDPRPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <GDPRPage />
  );
}

export const Route = createFileRoute("/_crm/gdpr/")({
  component: RouteComponent,
});
