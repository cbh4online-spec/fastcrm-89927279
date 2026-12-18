import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const BuilderAssetEditorPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/builder/BuilderAssetEditorPage")));

function RouteComponent() {
  return (
    <BuilderAssetEditorPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/builder/$id/")({
  component: RouteComponent,
});
