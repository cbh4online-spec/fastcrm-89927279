import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const TelegramPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/TelegramPage")));

function RouteComponent() {
  return (
    <TelegramPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/telegram/")({
  component: RouteComponent,
});
