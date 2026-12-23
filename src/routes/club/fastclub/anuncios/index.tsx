import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AnunciosPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/AnunciosPage")));

function RouteComponent() {
  return (
    <AnunciosPage />
  );
}

export const Route = createFileRoute("/club/fastclub/anuncios/")({
  component: RouteComponent,
});
