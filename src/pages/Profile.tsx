import { Navigate } from "@/lib/router-compat";

export default function Profile() {
  return <Navigate to="/settings/profile" replace />;
}
