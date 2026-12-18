import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Login = lazy(() => import("@/pages/Login"));

function RouteComponent() {
  return (
    <Login />
  );
}

export const Route = createFileRoute("/_crm/login/")({
  component: RouteComponent,
});
