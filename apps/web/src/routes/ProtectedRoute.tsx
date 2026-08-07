// ============================================
// Route Guards
// ============================================

import { type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { FullScreenSpinner } from "@taskflow/ui";
import { useAuthStore } from "../stores/authStore";

export const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { user, loading } = useAuthStore();
  const location = useLocation();

  if (loading) return <FullScreenSpinner label="Restoring your session…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <>{children}</>;
};

export const PublicOnlyRoute = ({ children }: { children: ReactNode }) => {
  const { user, loading } = useAuthStore();
  if (loading) return <FullScreenSpinner />;
  if (user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};
