import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJHistoricalImport = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/student-journey/SJHistoricalImport")));

function RouteComponent() {
  return (
    <SJLayout><SJHistoricalImport /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/import/")({
  component: RouteComponent,
});
