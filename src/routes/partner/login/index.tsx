import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { Suspense, lazy } from "react";
import { PartnerLoadingScreen } from "@/components/partner/PartnerLoadingScreen";

const PartnerLoginPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/partner/PartnerLoginPage")));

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
