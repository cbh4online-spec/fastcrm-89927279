import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const NewContactPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/contacts/NewContactPage")));

function RouteComponent() {
  return (
    <NewContactPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/contacts/new/")({
  component: RouteComponent,
});
