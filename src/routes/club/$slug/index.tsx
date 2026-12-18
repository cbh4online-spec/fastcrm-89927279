import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { AuthProvider } from "@/contexts/AuthContext";
import { lazy } from "react";

const PublicCommunityPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/community/PublicCommunityPage")));

function RouteComponent() {
  return (
    <AuthProvider><PublicCommunityPage /></AuthProvider>
  );
}

export const Route = createFileRoute("/club/$slug/")({
  component: RouteComponent,
});
