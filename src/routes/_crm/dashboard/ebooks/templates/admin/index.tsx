import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const EbookTemplatesAdminPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/EbookTemplatesAdminPage")));

function RouteComponent() {
  return (
    <EbookTemplatesAdminPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ebooks/templates/admin/")({
  component: RouteComponent,
});
