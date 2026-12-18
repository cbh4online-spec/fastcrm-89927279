import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { AuthProvider } from "@/contexts/AuthContext";
import { lazy } from "react";

const LiveStudio = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/LiveStudio")));

function RouteComponent() {
  return (
    <AuthProvider><LiveStudio /></AuthProvider>
  );
}

export const Route = createFileRoute("/marketplace/lives/studio/")({
  component: RouteComponent,
});
