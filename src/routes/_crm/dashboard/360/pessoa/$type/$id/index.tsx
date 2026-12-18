import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const R360PersonPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/R360PersonPage")));

function RouteComponent() {
  return (
    <R360PersonPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/360/pessoa/$type/$id/")({
  component: RouteComponent,
});
