import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const DesafioPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/DesafioPage")));

function RouteComponent() {
  return (
    <DesafioPage />
  );
}

export const Route = createFileRoute("/club/fastclub/desafio-7-dias/")({
  component: RouteComponent,
});
