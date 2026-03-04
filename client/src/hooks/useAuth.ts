import { useAuthActions, useAuthToken } from "@convex-dev/auth/react";
import { useEffect, useState } from "react";

export function useAuth() {
  const token = useAuthToken();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // When token resolves to string or null, we're done loading.
    setLoading(token === undefined);
  }, [token]);

  // For now we just expose presence of a token as auth state.
  // You can later extend this to fetch the current user via a Convex query.
  const isAuthenticated = !!token;

  return {
    user: null,
    loading,
    isAuthenticated,
    // Re-export actions for convenience in components if needed.
    ...useAuthActions(),
  };
}
