import { Navigate } from "@/lib/router-compat";

export default function MetaInboxRedirect() {
  return <Navigate to="/dashboard/inbox?channel=messenger" replace />;
}
