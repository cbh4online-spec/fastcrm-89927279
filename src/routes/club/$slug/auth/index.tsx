import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { AuthProvider } from "@/contexts/AuthContext";
import { lazy } from "react";

const CommunityAuthPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/community/CommunityAuthPage")));

function RouteComponent() {
  return (
    <AuthProvider><CommunityAuthPage /></AuthProvider>
  );
}

export const Route = createFileRoute("/club/$slug/auth/")({
  component: RouteComponent,
});
