import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PublicBioShortLink = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/PublicBioShortLink")));

function RouteComponent() {
  return (
    <PublicBioShortLink />
  );
}

export const Route = createFileRoute("/b/$shortCode/")({
  component: RouteComponent,
});
