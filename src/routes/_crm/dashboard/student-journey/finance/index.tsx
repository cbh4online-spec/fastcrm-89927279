import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJFinance = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/student-journey/SJFinance")));

function RouteComponent() {
  return (
    <SJLayout><SJFinance /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/finance/")({
  component: RouteComponent,
});
