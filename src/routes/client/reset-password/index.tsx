import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientResetPasswordPage = lazy(() => import("@/pages/client/ClientResetPasswordPage"));

function RouteComponent() {
  return (
    <ClientResetPasswordPage />
  );
}

export const Route = createFileRoute("/client/reset-password/")({
  component: RouteComponent,
});
