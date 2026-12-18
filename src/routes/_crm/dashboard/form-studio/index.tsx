import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const FormStudioPage = lazy(() => import("@/pages/FormStudioPage"));

function RouteComponent() {
  return (
    <FormStudioPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/form-studio/")({
  component: RouteComponent,
});
