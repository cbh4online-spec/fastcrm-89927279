import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const IAAvancadaPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/IAAvancadaPage")));

function RouteComponent() {
  return (
    <IAAvancadaPage />
  );
}

export const Route = createFileRoute("/club/fastclub/ia-avancada/")({
  component: RouteComponent,
});
