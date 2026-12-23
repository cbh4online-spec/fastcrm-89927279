import { createFileRoute } from "@tanstack/react-router";
import { useParams, Navigate } from "@/lib/router-compat";

// Redirect legacy /c2c/:slug/* to /marketplace/:slug/*
function C2CRedirectToMarketplace() {
  const { workspaceSlug, "*": legacySplat, _splat } = useParams();
  const rest = _splat ?? legacySplat;
  const suffix = rest ? `/${rest}` : "";
  return <Navigate to={`/marketplace/${workspaceSlug}${suffix}${window.location.search}`} replace />;
}

function RouteComponent() {
  return (
    <C2CRedirectToMarketplace />
  );
}

export const Route = createFileRoute("/c2c/$workspaceSlug/$")({
  component: RouteComponent,
});
