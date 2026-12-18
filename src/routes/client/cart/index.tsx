import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientCartPage = lazy(() => import("@/pages/client/ClientCartPage"));

function RouteComponent() {
  return (
    <ClientCartPage />
  );
}

export const Route = createFileRoute("/client/cart/")({
  component: RouteComponent,
});
