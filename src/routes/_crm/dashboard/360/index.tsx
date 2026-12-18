import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const R360BoardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/R360BoardPage")));

function RouteComponent() {
  return (
    <R360BoardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/360/")({
  component: RouteComponent,
});
