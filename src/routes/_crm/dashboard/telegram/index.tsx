import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const TelegramPage = lazy(() => import("@/pages/TelegramPage"));

function RouteComponent() {
  return (
    <TelegramPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/telegram/")({
  component: RouteComponent,
});
