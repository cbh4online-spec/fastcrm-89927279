import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientCartPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientCartPage")));

function RouteComponent() {
  return (
    <ClientCartPage />
  );
}

export const Route = createFileRoute("/client/cart/")({
  component: RouteComponent,
});
