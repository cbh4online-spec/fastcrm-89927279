import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PublicWhatsAppConsentPage = lazy(() => import("@/pages/PublicWhatsAppConsentPage"));

function RouteComponent() {
  return (
    <PublicWhatsAppConsentPage />
  );
}

export const Route = createFileRoute("/consentimento-whatsapp/")({
  component: RouteComponent,
});
