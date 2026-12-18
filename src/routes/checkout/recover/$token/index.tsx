import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const RecoverCartPage = lazy(() => import("@/pages/checkout/RecoverCartPage"));

function RouteComponent() {
  return (
    <RecoverCartPage />
  );
}

export const Route = createFileRoute("/checkout/recover/$token/")({
  component: RouteComponent,
});
