import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientProtocolDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientProtocolDetailPage")));

function RouteComponent() {
  return (
    <ClientProtocolDetailPage />
  );
}

export const Route = createFileRoute("/client/protocol/$id/")({
  component: RouteComponent,
});
