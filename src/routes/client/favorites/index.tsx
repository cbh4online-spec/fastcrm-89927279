import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientFavoritesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientFavoritesPage")));

function RouteComponent() {
  return (
    <ClientFavoritesPage />
  );
}

export const Route = createFileRoute("/client/favorites/")({
  component: RouteComponent,
});
