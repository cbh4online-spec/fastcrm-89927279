import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const EditContactPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/contacts/EditContactPage")));

function RouteComponent() {
  return (
    <EditContactPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/contacts/$id/edit/")({
  component: RouteComponent,
});
