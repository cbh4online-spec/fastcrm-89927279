import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const BoardCenterPage = lazy(() => import("@/pages/BoardCenterPage"));

function RouteComponent() {
  return (
    <BoardCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/board/")({
  component: RouteComponent,
});
