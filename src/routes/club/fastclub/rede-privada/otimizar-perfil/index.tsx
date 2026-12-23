import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const OtimizarPerfilPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/rede-privada/OtimizarPerfilPage")));

function RouteComponent() {
  return (
    <OtimizarPerfilPage />
  );
}

export const Route = createFileRoute("/club/fastclub/rede-privada/otimizar-perfil/")({
  component: RouteComponent,
});
