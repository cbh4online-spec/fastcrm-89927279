import { createFileRoute } from "@tanstack/react-router";
import { AuthProvider } from "@/contexts/AuthContext";
import { lazy } from "react";

const C2CPublicSellerProfile = lazy(() => import("@/pages/c2c/C2CPublicSellerProfile"));

function RouteComponent() {
  return (
    <AuthProvider><C2CPublicSellerProfile /></AuthProvider>
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/seller/$sellerId/")({
  component: RouteComponent,
});
