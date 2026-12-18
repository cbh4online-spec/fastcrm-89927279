import { createFileRoute } from "@tanstack/react-router";
import { AuthProvider } from "@/contexts/AuthContext";
import { WorkspaceProvider } from "@/contexts/WorkspaceContext";
import { ActivityProfileProvider } from "@/contexts/ActivityProfileContext";
import { WorkspaceInstanceProvider } from "@/contexts/WorkspaceInstanceContext";
import { SubscriptionProvider } from "@/contexts/SubscriptionContext";
import { EnrichmentProcessorProvider } from "@/contexts/EnrichmentProcessorContext";
import { Suspense } from "react";
import { EnrichmentFloatingIndicator } from "@/components/enrichment/EnrichmentFloatingIndicator";
import { ScheduledWhatsAppDispatcher } from "@/components/whatsapp/ScheduledWhatsAppDispatcher";
import { SequenceAutoDispatcher } from "@/components/tasks/SequenceAutoDispatcher";
import { AppointmentReminderDispatcher } from "@/components/whatsapp/AppointmentReminderDispatcher";
import { ActivationProvider } from "@/features/activation/components/ActivationProvider";
import { OnboardingShortcutProvider } from "@/components/onboarding/OnboardingShortcutProvider";
import { GDPRBanner } from "@/modules/growth-seo";
import { Outlet } from "@/lib/router-compat";

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
  </div>
);

function RouteComponent() {
  return (
    <AuthProvider>
      <WorkspaceProvider>
        <ActivityProfileProvider>
          <WorkspaceInstanceProvider>
            <SubscriptionProvider>
              <EnrichmentProcessorProvider>
                <Suspense fallback={<PageLoader />}>
                  <Outlet />
                </Suspense>
                <EnrichmentFloatingIndicator />
                <ScheduledWhatsAppDispatcher />
                <SequenceAutoDispatcher />
                <AppointmentReminderDispatcher />
                <ActivationProvider />
                <OnboardingShortcutProvider />
                <GDPRBanner />
              </EnrichmentProcessorProvider>
            </SubscriptionProvider>
          </WorkspaceInstanceProvider>
        </ActivityProfileProvider>
      </WorkspaceProvider>
    </AuthProvider>
  );
}

export const Route = createFileRoute("/_crm")({
  component: RouteComponent,
});
