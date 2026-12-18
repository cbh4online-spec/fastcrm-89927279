import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const RentalContractNewPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/modules/rentals/pages/RentalContractNewPage")));

function RouteComponent() {
  return (
    <RentalContractNewPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/rentals/new/")({
  component: RouteComponent,
});
