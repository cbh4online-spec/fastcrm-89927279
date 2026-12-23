import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PublicEbookPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/PublicEbookPage")));

function RouteComponent() {
  return (
    <PublicEbookPage />
  );
}

export const Route = createFileRoute("/ebook/$slug/")({
  component: RouteComponent,
});
