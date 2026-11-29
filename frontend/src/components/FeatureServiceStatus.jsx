import { CheckCircle, WarningCircle } from "@phosphor-icons/react";
import { useServiceStatus } from "../context/ServiceStatusContext.jsx";

export function useFeatureAvailability(requiredServices) {
  const { loading, error, services } = useServiceStatus();
  const missing = loading || error || !services
    ? []
    : requiredServices.filter((key) => services[key]?.configured !== true);

  return {
    loading,
    error,
    missing,
    unavailable: !loading && !error && missing.length > 0,
  };
}

export default function FeatureServiceStatus({ requiredServices, className = "" }) {
  const { loading, error, services } = useServiceStatus();

  if (loading) {
    return (
      <div className={`feature-service-status ${className}`} role="status">
        <p className="feature-status-neutral">Checking required service configuration…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`feature-service-status feature-status-error ${className}`} role="alert">
        <WarningCircle size={18} />
        <span>Unable to verify service configuration. Please try again.</span>
      </div>
    );
  }

  const missing = requiredServices.filter((key) => services?.[key]?.configured !== true);
  const allReady = missing.length === 0;

  return (
    <div className={`feature-service-status ${className}`}>
      <strong className="feature-status-heading">Required services</strong>
      <div className="feature-status-list">
        {requiredServices.map((key) => {
          const service = services?.[key];
          const configured = service?.configured === true;
          return (
            <span
              className={`feature-status-item ${configured ? "feature-status-configured" : "feature-status-missing"}`}
              key={key}
            >
              {configured ? <CheckCircle size={15} weight="fill" /> : <WarningCircle size={15} weight="fill" />}
              <span>{service?.name || key}</span>
              <strong>
                {configured
                  ? "Configured"
                  : key === "firebaseAdmin"
                    ? "BACKEND CONFIGURATION MISSING"
                    : "API KEY NOT SET"}
              </strong>
            </span>
          );
        })}
      </div>
      {allReady ? (
        <p className="feature-status-ready">All required services are ready.</p>
      ) : (
        <p className="feature-status-warning">
          This feature is currently unavailable because {missing
            .map((key) => services?.[key]?.name || key)
            .join(", ")} is not configured.
        </p>
      )}
    </div>
  );
}
