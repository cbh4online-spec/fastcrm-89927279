import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Login = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Login")));

function RouteComponent() {
  return (
    <Login />
  );
}

export const Route = createFileRoute("/_crm/login/")({
  component: RouteComponent,
});
