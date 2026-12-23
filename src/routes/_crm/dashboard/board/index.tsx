import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const BoardCenterPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/BoardCenterPage")));

function RouteComponent() {
  return (
    <BoardCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/board/")({
  component: RouteComponent,
});
