import { useCallback, useEffect, useState } from "react";
import { useAuthenticatedApi } from "./usePatientApi.js";
import { sortMaterialsNewestFirst } from "../utils/materials.js";

export function useDoctorMaterials() {
  const request = useAuthenticatedApi();
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMaterials = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await request("/api/v1/doctor/materials");
      if (response?.success !== true || !Array.isArray(response.data)) {
        throw new Error("The server returned an invalid assigned materials response.");
      }
      setMaterials(sortMaterialsNewestFirst(response.data));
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
