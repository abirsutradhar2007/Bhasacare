import { useCallback, useEffect, useState } from "react";
import { usePatientApi } from "./usePatientApi.js";

export function usePatientMaterials() {
  const request = usePatientApi();
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMaterials = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await request("/api/v1/patient/materials");
      if (!Array.isArray(response?.data)) {
        throw new Error("The server returned an invalid materials response.");
      }
      setMaterials(response.data);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  return { materials, loading, error, reload: loadMaterials };
}
