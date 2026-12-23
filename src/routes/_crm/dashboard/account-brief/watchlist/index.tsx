import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefWatchlistPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefWatchlistPage")));

function RouteComponent() {
  return (
    <AccountBriefWatchlistPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/watchlist/")({
  component: RouteComponent,
});
