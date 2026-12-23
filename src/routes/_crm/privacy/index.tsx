import { createFileRoute } from "@tanstack/react-router";
import { PrivacyPolicyPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <PrivacyPolicyPage />
  );
}

export const Route = createFileRoute("/_crm/privacy/")({
  component: RouteComponent,
});
