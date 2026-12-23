import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const EmailsToValidatePage = lazy(() =>
  import.meta.env.SSR
    ? (ssrPageStub as never)
    : import("@/pages/EmailsToValidatePage"),
);

function RouteComponent() {
  return <EmailsToValidatePage />;
}

export const Route = createFileRoute("/_crm/dashboard/inbox/emails-validar/")({
  component: RouteComponent,
});
