import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ResetPassword = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ResetPassword")));

function RouteComponent() {
  return (
    <ResetPassword />
  );
}

export const Route = createFileRoute("/_crm/reset-password/")({
  component: RouteComponent,
});
