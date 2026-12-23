import { createFileRoute } from "@tanstack/react-router";
import { useParams, Navigate } from "@/lib/router-compat";

// /lp/:workspaceSlug/:pageSlug → redirect to canonical /p/:workspaceSlug/:pageSlug
function LandingPageAliasRedirect() {
  const { workspaceSlug, pageSlug } = useParams();
  return <Navigate to={`/p/${workspaceSlug}/${pageSlug}${window.location.search}`} replace />;
}

function RouteComponent() {
  return (
    <LandingPageAliasRedirect />
  );
}

export const Route = createFileRoute("/lp/$workspaceSlug/$pageSlug/")({
  component: RouteComponent,
});
