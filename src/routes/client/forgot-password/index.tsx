import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientForgotPasswordPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientForgotPasswordPage")));

function RouteComponent() {
  return (
    <ClientForgotPasswordPage />
  );
}

export const Route = createFileRoute("/client/forgot-password/")({
  component: RouteComponent,
});
