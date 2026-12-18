import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { AuthProvider } from "@/contexts/AuthContext";
import { lazy } from "react";

const C2CPublicGoLiveSetup = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CPublicGoLiveSetup")));

function RouteComponent() {
  return (
    <AuthProvider><C2CPublicGoLiveSetup /></AuthProvider>
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/go-live/")({
  component: RouteComponent,
});
