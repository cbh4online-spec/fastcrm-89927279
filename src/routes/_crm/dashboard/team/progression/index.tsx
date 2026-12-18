import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const TeamProgressionPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/team/TeamProgressionPage")));

function RouteComponent() {
  return (
    <TeamProgressionPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/team/progression/")({
  component: RouteComponent,
});
