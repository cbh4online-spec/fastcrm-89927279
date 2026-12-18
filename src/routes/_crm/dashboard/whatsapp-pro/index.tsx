import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppPro = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppPro")));

function RouteComponent() {
  return (
    <WhatsAppPro />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/")({
  component: RouteComponent,
});
