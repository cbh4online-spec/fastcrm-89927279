import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PublicEbookShortLink = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/PublicEbookShortLink")));

function RouteComponent() {
  return (
    <PublicEbookShortLink />
  );
}

export const Route = createFileRoute("/e/$shortCode/")({
  component: RouteComponent,
});
