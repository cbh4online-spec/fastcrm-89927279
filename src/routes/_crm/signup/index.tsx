import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Signup = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Signup")));

function RouteComponent() {
  return (
    <Signup />
  );
}

export const Route = createFileRoute("/_crm/signup/")({
  component: RouteComponent,
});
