import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const EbooksPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/EbooksPage")));

function RouteComponent() {
  return (
    <EbooksPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ebooks/")({
  component: RouteComponent,
});
