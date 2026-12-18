import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const HostAwareHome = lazy(() => import("@/pages/HostAwareHome"));

function RouteComponent() {
  return (
    <HostAwareHome />
  );
}

export const Route = createFileRoute("/")({
  component: RouteComponent,
});
