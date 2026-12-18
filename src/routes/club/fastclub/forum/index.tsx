import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ForumPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/community/ForumPage")));

function RouteComponent() {
  return (
    <ForumPage />
  );
}

export const Route = createFileRoute("/club/fastclub/forum/")({
  component: RouteComponent,
});
