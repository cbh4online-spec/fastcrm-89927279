import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ConversionHub = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ConversionHub")));

function RouteComponent() {
  return (
    <ConversionHub />
  );
}

export const Route = createFileRoute("/_crm/dashboard/conversion/")({
  component: RouteComponent,
});
