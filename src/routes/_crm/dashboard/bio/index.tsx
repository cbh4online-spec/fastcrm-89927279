import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const BioOS = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/BioOS")));

function RouteComponent() {
  return (
    <BioOS />
  );
}

export const Route = createFileRoute("/_crm/dashboard/bio/")({
  component: RouteComponent,
});
