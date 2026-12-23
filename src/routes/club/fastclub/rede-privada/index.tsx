import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const RedePrivadaPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/RedePrivadaPage")));

function RouteComponent() {
  return (
    <RedePrivadaPage />
  );
}

export const Route = createFileRoute("/club/fastclub/rede-privada/")({
  component: RouteComponent,
});
