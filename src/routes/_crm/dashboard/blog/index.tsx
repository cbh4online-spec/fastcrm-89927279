import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const BlogDashboard = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/blog/index")));

function RouteComponent() {
  return (
    <BlogDashboard />
  );
}

export const Route = createFileRoute("/_crm/dashboard/blog/")({
  component: RouteComponent,
});
