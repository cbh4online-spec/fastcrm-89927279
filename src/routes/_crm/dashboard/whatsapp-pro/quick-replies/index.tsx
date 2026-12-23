import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppQuickRepliesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppQuickRepliesPage")));

function RouteComponent() {
  return (
    <WhatsAppQuickRepliesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/quick-replies/")({
  component: RouteComponent,
});
