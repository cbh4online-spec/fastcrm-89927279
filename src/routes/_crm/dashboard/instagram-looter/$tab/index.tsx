import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const InstagramLooterPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/InstagramLooterPage")));

function RouteComponent() {
  return (
    <InstagramLooterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/instagram-looter/$tab/")({
  component: RouteComponent,
});
