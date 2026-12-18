import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const FormStudioPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/FormStudioPage")));

function RouteComponent() {
  return (
    <FormStudioPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/form-studio/")({
  component: RouteComponent,
});
