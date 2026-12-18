import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AIDocumentOCRPage = lazy(() => import("@/pages/AIDocumentOCRPage"));

function RouteComponent() {
  return (
    <AIDocumentOCRPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-document-ocr/")({
  component: RouteComponent,
});
