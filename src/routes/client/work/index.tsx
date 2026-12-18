import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientWorkPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientWorkPage")));

function RouteComponent() {
  return (
    <ClientWorkPage />
  );
}

export const Route = createFileRoute("/client/work/")({
  component: RouteComponent,
});
