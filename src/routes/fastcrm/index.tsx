import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const FastCRMLanding = lazy(() => import("@/pages/FastCRMLanding"));

function RouteComponent() {
  return (
    <FastCRMLanding />
  );
}

export const Route = createFileRoute("/fastcrm/")({
  component: RouteComponent,
});
