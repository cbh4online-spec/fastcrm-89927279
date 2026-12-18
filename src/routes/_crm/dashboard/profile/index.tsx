import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Profile = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Profile").catch(() => ({ default: () => { window.location.reload(); return null; } })) as never));

function RouteComponent() {
  return (
    <Profile />
  );
}

export const Route = createFileRoute("/_crm/dashboard/profile/")({
  component: RouteComponent,
});
