import { createFileRoute } from "@tanstack/react-router";
import { StoreThemeLayout } from "@/components/store/theme/StoreThemeScope";

function RouteComponent() {
  return (
    <StoreThemeLayout />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug")({
  component: RouteComponent,
});
