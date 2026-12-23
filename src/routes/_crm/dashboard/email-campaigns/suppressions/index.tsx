import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const SuppressionsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/SuppressionsPage")));

function RouteComponent() {
  return (
    <SuppressionsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/email-campaigns/suppressions/")({
  component: RouteComponent,
});
