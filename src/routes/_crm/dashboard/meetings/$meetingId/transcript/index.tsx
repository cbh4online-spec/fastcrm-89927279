import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MeetingTranscriptPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/MeetingTranscriptPage")));

function RouteComponent() {
  return (
    <MeetingTranscriptPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meetings/$meetingId/transcript/")({
  component: RouteComponent,
});
