import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ContactDetail = lazy(() => import("@/pages/ContactDetail"));

function RouteComponent() {
  return (
    <ContactDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/contacts/$id/")({
  component: RouteComponent,
});
