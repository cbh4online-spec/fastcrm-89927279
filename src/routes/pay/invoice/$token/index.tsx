import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PublicInvoicePayPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/public/PublicInvoicePayPage")));

function RouteComponent() {
  return (
    <PublicInvoicePayPage />
  );
}

export const Route = createFileRoute("/pay/invoice/$token/")({
  component: RouteComponent,
});
