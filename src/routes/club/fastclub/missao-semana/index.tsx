import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MissaoSemanaPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/MissaoSemanaPage")));

function RouteComponent() {
  return (
    <MissaoSemanaPage />
  );
}

export const Route = createFileRoute("/club/fastclub/missao-semana/")({
  component: RouteComponent,
});
