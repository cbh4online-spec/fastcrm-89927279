import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MemberPanelPage = lazy(() => import("@/pages/MemberPanelPage"));

function RouteComponent() {
  return (
    <MemberPanelPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/member/")({
  component: RouteComponent,
});
