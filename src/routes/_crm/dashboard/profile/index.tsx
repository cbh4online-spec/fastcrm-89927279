import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Profile = lazy(() => import("@/pages/Profile").catch(() => ({ default: () => { window.location.reload(); return null; } })) as never);

function RouteComponent() {
  return (
    <Profile />
  );
}

export const Route = createFileRoute("/_crm/dashboard/profile/")({
  component: RouteComponent,
});
