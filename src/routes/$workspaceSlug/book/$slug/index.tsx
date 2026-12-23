import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PublicBookingPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/PublicBookingPage")));

function RouteComponent() {
  return (
    <PublicBookingPage />
  );
}

export const Route = createFileRoute("/$workspaceSlug/book/$slug/")({
  component: RouteComponent,
});
