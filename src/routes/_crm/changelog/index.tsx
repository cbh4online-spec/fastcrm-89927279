import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ChangelogPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ChangelogPage")));

function RouteComponent() {
  return (
    <ChangelogPage />
  );
}

export const Route = createFileRoute("/_crm/changelog/")({
  component: RouteComponent,
});
