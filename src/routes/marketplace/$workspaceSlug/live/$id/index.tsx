import { createFileRoute } from "@tanstack/react-router";
import { StoreCartProvider } from "@/contexts/StoreCartContext";
import { lazy } from "react";

const C2CPublicLivestreamViewer = lazy(() => import("@/pages/c2c/C2CPublicLivestreamViewer"));

function RouteComponent() {
  return (
    <StoreCartProvider><C2CPublicLivestreamViewer /></StoreCartProvider>
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/live/$id/")({
  component: RouteComponent,
});
