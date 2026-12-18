import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientFavoritesPage = lazy(() => import("@/pages/client/ClientFavoritesPage"));

function RouteComponent() {
  return (
    <ClientFavoritesPage />
  );
}

export const Route = createFileRoute("/client/favorites/")({
  component: RouteComponent,
});
