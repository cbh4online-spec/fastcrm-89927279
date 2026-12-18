import { createFileRoute } from "@tanstack/react-router";
import { CookiePolicyPage } from "@/modules/growth-seo";

function RouteComponent() {
  return (
    <CookiePolicyPage />
  );
}

export const Route = createFileRoute("/_crm/cookies/")({
  component: RouteComponent,
});
