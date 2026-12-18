import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Contacts = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Contacts")));

function RouteComponent() {
  return (
    <Contacts />
  );
}

export const Route = createFileRoute("/_crm/dashboard/contacts/")({
  component: RouteComponent,
});
