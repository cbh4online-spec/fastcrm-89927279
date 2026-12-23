import { createFileRoute } from "@tanstack/react-router";
import { StoreCartProvider } from "@/contexts/StoreCartContext";
import { Outlet } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <StoreCartProvider>
      <Outlet />
    </StoreCartProvider>
  );
}

export const Route = createFileRoute("/store")({
  component: RouteComponent,
});
