import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ComoFuncionaPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/rede-privada/ComoFuncionaPage")));

function RouteComponent() {
  return (
    <ComoFuncionaPage />
  );
}

export const Route = createFileRoute("/club/fastclub/rede-privada/como-funciona/")({
  component: RouteComponent,
});
