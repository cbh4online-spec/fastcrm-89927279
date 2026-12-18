import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ChangelogPage = lazy(() => import("@/pages/ChangelogPage"));

function RouteComponent() {
  return (
    <ChangelogPage />
  );
}

export const Route = createFileRoute("/_crm/changelog/")({
  component: RouteComponent,
});
