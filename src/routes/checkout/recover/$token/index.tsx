import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const RecoverCartPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/checkout/RecoverCartPage")));

function RouteComponent() {
  return (
    <RecoverCartPage />
  );
}

export const Route = createFileRoute("/checkout/recover/$token/")({
  component: RouteComponent,
});
