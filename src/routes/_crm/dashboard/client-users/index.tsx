import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientUsersPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ClientUsersPage")));

function RouteComponent() {
  return (
    <ClientUsersPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/client-users/")({
  component: RouteComponent,
});
