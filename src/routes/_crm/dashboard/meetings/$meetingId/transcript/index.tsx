import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MeetingTranscriptPage = lazy(() => import("@/pages/MeetingTranscriptPage"));

function RouteComponent() {
  return (
    <MeetingTranscriptPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meetings/$meetingId/transcript/")({
  component: RouteComponent,
});
