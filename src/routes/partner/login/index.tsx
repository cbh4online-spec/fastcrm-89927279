import { createFileRoute } from "@tanstack/react-router";
import { Suspense, lazy } from "react";
import { PartnerLoadingScreen } from "@/components/partner/PartnerLoadingScreen";

const PartnerLoginPage = lazy(() => import("@/pages/partner/PartnerLoginPage"));

function RouteComponent() {
  return (
    <Suspense fallback={<PartnerLoadingScreen message="A preparar o portal…" />}>
                <PartnerLoginPage />
              </Suspense>
  );
}

export const Route = createFileRoute("/partner/login/")({
  component: RouteComponent,
});
