import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const LaboratorioPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/LaboratorioPage")));

function RouteComponent() {
  return (
    <LaboratorioPage />
  );
}

export const Route = createFileRoute("/club/fastclub/laboratorio/")({
  component: RouteComponent,
});
