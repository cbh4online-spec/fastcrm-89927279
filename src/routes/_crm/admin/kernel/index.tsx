import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const KernelAdminPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/KernelAdminPage")));

function RouteComponent() {
  return (
    <KernelAdminPage />
  );
}

export const Route = createFileRoute("/_crm/admin/kernel/")({
  component: RouteComponent,
});
