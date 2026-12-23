import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const KernelMonitorPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/KernelMonitorPage")));

function RouteComponent() {
  return (
    <KernelMonitorPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/kernel/")({
  component: RouteComponent,
});
