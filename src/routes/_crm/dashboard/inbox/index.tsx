import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Inbox = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Inbox")));

function RouteComponent() {
  return (
    <Inbox />
  );
}

export const Route = createFileRoute("/_crm/dashboard/inbox/")({
  component: RouteComponent,
});
