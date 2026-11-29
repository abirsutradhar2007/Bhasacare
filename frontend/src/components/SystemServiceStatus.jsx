import { ArrowClockwise, CheckCircle, WarningCircle } from "@phosphor-icons/react";
import { useServiceStatus } from "../context/ServiceStatusContext.jsx";

const descriptions = {
  groq: "Audio transcription",
  deepl: "Translation",
  gemini: "AI summaries",
  firebaseAdmin: "Authentication and data",
};

export default function SystemServiceStatus() {
  const { loading, error, services, refresh } = useServiceStatus();
  const entries = services
    ? ["groq", "deepl", "gemini", "firebaseAdmin"].map((key) => [key, services[key]])
    : [];

  return (
    <section className="system-status-card" aria-labelledby="system-status-title">
      <div className="section-title-row">
        <div>
          <p className="eyebrow">Backend configuration</p>
          <h2 id="system-status-title">System Service Status</h2>
        </div>
        <button className="button button-secondary status-refresh" type="button" onClick={refresh} disabled={loading}>
          <ArrowClockwise size={16} />
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="status-neutral" role="status">Checking service configuration…</p>
      ) : error ? (
        <div className="status-error" role="alert">
          <WarningCircle size={20} />
          <span>{error}</span>
        </div>
      ) : (
        <div className="system-status-list">
          {entries.map(([key, service]) => (
            <div className="system-status-row" key={key}>
              <div>
                <strong>{service?.name || key}</strong>
                <small>{descriptions[key]}</small>
              </div>
              {service?.configured ? (
                <span className="status-badge status-configured">
                  <CheckCircle size={15} /> Configured
                </span>
              ) : (
                <span className="status-badge status-missing">
                  <WarningCircle size={15} />
                  {key === "firebaseAdmin" ? "Backend configuration missing" : "API key not set"}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
