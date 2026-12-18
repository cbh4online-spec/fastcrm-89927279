import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const GenerateLandingImages = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/GenerateLandingImages")));

function RouteComponent() {
  return (
    <GenerateLandingImages />
  );
}

export const Route = createFileRoute("/_crm/admin/generate-landing-images/")({
  component: RouteComponent,
});
