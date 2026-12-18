import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const EbookTemplateGalleryPage = lazy(() => import("@/pages/EbookTemplateGalleryPage"));

function RouteComponent() {
  return (
    <EbookTemplateGalleryPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ebooks/templates/")({
  component: RouteComponent,
});
