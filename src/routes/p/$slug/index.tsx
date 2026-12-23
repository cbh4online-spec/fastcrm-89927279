import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const BuilderPublicPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/builder/BuilderPublicPage")));

function RouteComponent() {
  return (
    <BuilderPublicPage />
  );
}

export const Route = createFileRoute("/p/$slug/")({
  component: RouteComponent,
});
