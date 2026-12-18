import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ContactDetail = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ContactDetail")));

function RouteComponent() {
  return (
    <ContactDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/contacts/$id/")({
  component: RouteComponent,
});
