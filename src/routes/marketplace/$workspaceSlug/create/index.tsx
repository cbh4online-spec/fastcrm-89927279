import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { AuthProvider } from "@/contexts/AuthContext";
import { lazy } from "react";

const C2CSellerRegistration = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CSellerRegistration")));

function RouteComponent() {
  return (
    <AuthProvider><C2CSellerRegistration /></AuthProvider>
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/create/")({
  component: RouteComponent,
});
