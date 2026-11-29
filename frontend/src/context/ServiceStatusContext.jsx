import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest } from "../services/api.js";

export const ServiceStatusContext = createContext(null);

export function ServiceStatusProvider({ children }) {
  const [state, setState] = useState({
    loading: true,
    error: "",
    services: null,
  });

  const refresh = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: "" }));
    try {
      const response = await apiRequest("/api/v1/system/status");
      if (response?.success !== true || !response.services) {
        throw new Error("Unable to check service configuration.");
      }
      setState({ loading: false, error: "", services: response.services });
    } catch (error) {
      setState({
        loading: false,
        error: "Unable to check service configuration.",
        services: null,
      });
    }
  }, []);

  useEffect(() => {
    refresh();
    const onFocus = () => refresh();
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [refresh]);

  return (
    <ServiceStatusContext.Provider value={{ ...state, refresh }}>
      {children}
    </ServiceStatusContext.Provider>
  );
}

export function useServiceStatus() {
  const context = useContext(ServiceStatusContext);
  if (!context) {
    throw new Error("useServiceStatus must be used within ServiceStatusProvider");
  }
  return context;
}
