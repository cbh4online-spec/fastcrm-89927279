import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StartHerePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/StartHerePage")));

function RouteComponent() {
  return (
    <StartHerePage />
  );
}

export const Route = createFileRoute("/club/fastclub/start-here/")({
  component: RouteComponent,
});
