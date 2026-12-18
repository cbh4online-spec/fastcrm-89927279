import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const RentalsListPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/modules/rentals/pages/RentalsListPage")));

function RouteComponent() {
  return (
    <RentalsListPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/rentals/")({
  component: RouteComponent,
});
