import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Signup = lazy(() => import("@/pages/Signup"));

function RouteComponent() {
  return (
    <Signup />
  );
}

export const Route = createFileRoute("/_crm/signup/")({
  component: RouteComponent,
});
