import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MemberPanelPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/MemberPanelPage")));

function RouteComponent() {
  return (
    <MemberPanelPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/member/")({
  component: RouteComponent,
});
