import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const RentalContractDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/modules/rentals/pages/RentalContractDetailPage")));

function RouteComponent() {
  return (
    <RentalContractDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/rentals/$id/")({
  component: RouteComponent,
});
