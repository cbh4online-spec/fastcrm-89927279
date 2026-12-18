import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Auth = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Auth")));

function RouteComponent() {
  return (
    <Auth />
  );
}

export const Route = createFileRoute("/_crm/auth/")({
  component: RouteComponent,
});
