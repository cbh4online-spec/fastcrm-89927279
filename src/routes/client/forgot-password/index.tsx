import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientForgotPasswordPage = lazy(() => import("@/pages/client/ClientForgotPasswordPage"));

function RouteComponent() {
  return (
    <ClientForgotPasswordPage />
  );
}

export const Route = createFileRoute("/client/forgot-password/")({
  component: RouteComponent,
});
