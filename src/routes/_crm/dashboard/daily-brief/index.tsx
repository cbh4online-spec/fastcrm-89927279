import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const DailyBriefPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/DailyBriefPage")));

function RouteComponent() {
  return (
    <DailyBriefPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/daily-brief/")({
  component: RouteComponent,
});
