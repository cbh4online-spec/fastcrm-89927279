import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const BlogDashboard = lazy(() => import("@/pages/dashboard/blog/index"));

function RouteComponent() {
  return (
    <BlogDashboard />
  );
}

export const Route = createFileRoute("/_crm/dashboard/blog/")({
  component: RouteComponent,
});
