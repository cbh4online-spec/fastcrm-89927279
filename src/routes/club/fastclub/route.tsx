import { createFileRoute } from "@tanstack/react-router";
import { AuthProvider } from "@/contexts/AuthContext";
import { WorkspaceProvider } from "@/contexts/WorkspaceContext";
import { WorkspaceInstanceProvider } from "@/contexts/WorkspaceInstanceContext";
import { ActivityProfileProvider } from "@/contexts/ActivityProfileContext";
import { SubscriptionProvider } from "@/contexts/SubscriptionContext";
import { ClubLayout } from "@/components/club/ClubLayout";
import { Outlet } from "@/lib/router-compat";

function FastClubLayout() {
  return (
    <AuthProvider>
      <WorkspaceProvider>
        <WorkspaceInstanceProvider>
          <ActivityProfileProvider>
            <SubscriptionProvider>
              <ClubLayout><Outlet /></ClubLayout>
            </SubscriptionProvider>
          </ActivityProfileProvider>
        </WorkspaceInstanceProvider>
      </WorkspaceProvider>
    </AuthProvider>
  );
}

function RouteComponent() {
  return (
    <FastClubLayout />
  );
}

export const Route = createFileRoute("/club/fastclub")({
  component: RouteComponent,
});
