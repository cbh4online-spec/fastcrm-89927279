import { createFileRoute } from "@tanstack/react-router";
import { CartProvider } from "@/contexts/CartContext";
import { Outlet } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <CartProvider>
      <Outlet />
    </CartProvider>
  );
}

export const Route = createFileRoute("/client")({
  component: RouteComponent,
});
