import { createFileRoute } from "@tanstack/react-router";
import { PartnerAuthProvider } from "@/contexts/PartnerAuthContext";
import { PartnerCartProvider } from "@/contexts/PartnerCartContext";
import { Outlet } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <PartnerAuthProvider>
      <PartnerCartProvider>
        <Outlet />
      </PartnerCartProvider>
    </PartnerAuthProvider>
  );
}

export const Route = createFileRoute("/partner")({
  component: RouteComponent,
});
