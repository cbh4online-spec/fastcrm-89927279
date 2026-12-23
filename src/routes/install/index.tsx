import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const InstallPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/InstallPage")));

function RouteComponent() {
  return (
    <InstallPage />
  );
}

export const Route = createFileRoute("/install/")({
  component: RouteComponent,
});
