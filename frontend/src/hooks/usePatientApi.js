import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError, apiRequest } from "../services/api.js";
import { useAuth } from "../context/useAuth.js";

export function useAuthenticatedApi() {
  const { firebaseUser, logout } = useAuth();
  const navigate = useNavigate();

  return useCallback(async (path, options = {}) => {
    if (!firebaseUser) {
      throw new Error("Please sign in to continue.");
    }

    try {
      const token = await firebaseUser.getIdToken();
      return await apiRequest(path, { ...options, token });
    } catch (error) {
      const invalidToken =
        (error instanceof ApiError && error.status === 401) ||
        ["auth/user-token-expired", "auth/invalid-user-token", "auth/user-disabled"].includes(error?.code);

      if (invalidToken) {
        await logout();
        navigate("/login", {
          replace: true,
          state: { message: "Your session expired. Please sign in again." },
        });
      }
      throw error;
    }
  }, [firebaseUser, logout, navigate]);
}

export function usePatientApi() {
  return useAuthenticatedApi();
}
