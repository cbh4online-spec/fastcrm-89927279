import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const EbookTemplateGalleryPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/EbookTemplateGalleryPage")));

function RouteComponent() {
  return (
    <EbookTemplateGalleryPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ebooks/templates/")({
  component: RouteComponent,
});
