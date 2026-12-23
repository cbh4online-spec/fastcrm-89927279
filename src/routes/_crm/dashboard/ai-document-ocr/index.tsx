import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AIDocumentOCRPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AIDocumentOCRPage")));

function RouteComponent() {
  return (
    <AIDocumentOCRPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-document-ocr/")({
  component: RouteComponent,
});
