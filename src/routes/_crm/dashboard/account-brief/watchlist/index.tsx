import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefWatchlistPage = lazy(() => import("@/pages/AccountBriefWatchlistPage"));

function RouteComponent() {
  return (
    <AccountBriefWatchlistPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/watchlist/")({
  component: RouteComponent,
});
