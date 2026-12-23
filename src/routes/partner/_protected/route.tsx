import { createFileRoute } from "@tanstack/react-router";
import { PartnerProtectedLayout } from "@/components/partner/PartnerProtectedLayout";

function RouteComponent() {
  return (
    <PartnerProtectedLayout />
  );
}

export const Route = createFileRoute("/partner/_protected")({
  component: RouteComponent,
});
