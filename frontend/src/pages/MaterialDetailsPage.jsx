import {
  ArrowClockwise,
  ArrowLeft,
  CalendarBlank,
  CheckCircle,
  Clock,
  GlobeHemisphereWest,
  Stethoscope,
  WarningCircle,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { usePatientApi } from "../hooks/usePatientApi.js";
import { doctorLabel, formatDate } from "../utils/materials.js";

export default function MaterialDetailsPage() {
  const { materialId } = useParams();
  const location = useLocation();
  const request = usePatientApi();
  const [material, setMaterial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(true);
  const [reportError, setReportError] = useState("");

  const loadReport = useCallback(async () => {
    setReportLoading(true);
    setReportError("");
    try {
      const response = await request(
        `/api/v1/patient/materials/${encodeURIComponent(materialId)}/report`,
      );
      if (
        !response?.data ||
        !Object.prototype.hasOwnProperty.call(response.data, "report")
      ) {
        throw new Error("The server returned an invalid report response.");
      }
      setReport(response?.data?.report ?? null);
    } catch (loadError) {
      setReportError(loadError.message);
    } finally {
      setReportLoading(false);
    }
  }, [materialId, request]);

  const loadMaterial = useCallback(async () => {
    setLoading(true);
    setError("");
    setMaterial(null);

    try {
      const response = await request(
        `/api/v1/patient/materials/${encodeURIComponent(materialId)}`,
      );
      if (!response?.data || typeof response.data !== "object") {
        throw new Error("The server returned an invalid material response.");
      }
      setMaterial(response.data);
      setLoading(false);
      await loadReport();
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [loadReport, materialId, request]);

  useEffect(() => {
    loadMaterial();
  }, [loadMaterial]);

  if (loading) {
    return (
      <div className="request-state" role="status">
        <span className="spinner" />
        <span>Loading material…</span>
      </div>
    );
  }

  if (error || !material) {
    return (
      <div className="detail-error-state" role="alert">
        <WarningCircle size={25} />
        <h1>We couldn’t load this material</h1>
        <p>{error || "Material not found."}</p>
        <div className="message-actions">
          <button className="button button-secondary" onClick={loadMaterial} type="button">
            <ArrowClockwise size={17} />
            Try again
          </button>
          <Link className="button button-primary" to="/patient/materials">
            <ArrowLeft size={17} />
            All materials
          </Link>
        </div>
      </div>
    );
  }

  const summary = material.summary || {};
  const symptoms = Array.isArray(summary.symptoms) ? summary.symptoms : [];

  return (
    <article className="material-details-page">
      {location.state?.notice && <div className="welcome-notice" role="status">{location.state.notice}</div>}
      <Link className="text-link detail-back-link" to="/patient/materials">
        <ArrowLeft size={17} />
        All materials
      </Link>
      <header className="material-detail-header">
        <div>
          <p className="eyebrow">Health material</p>
          <h1>{summary.chiefComplaint || "Your health concern"}</h1>
        </div>
        <span className="detail-date"><CalendarBlank size={17} />{formatDate(material.createdAt)}</span>
      </header>

      <div className="material-detail-meta">
        <span><GlobeHemisphereWest size={17} />Original language: {material.originalLanguage || "Not specified"}</span>
        <span><Stethoscope size={17} />Doctor: {doctorLabel(material)}</span>
      </div>

      <section className="detail-summary-card">
        <div className="detail-section-heading">
          <span className="detail-section-icon"><CheckCircle size={20} /></span>
          <div>
            <p className="eyebrow">AI-generated summary</p>
            <h2>At a glance</h2>
          </div>
        </div>
        <div className="summary-facts">
          <div className="summary-fact">
            <h3>Symptoms</h3>
            {symptoms.length ? (
              <ul className="symptom-list">
                {symptoms.map((symptom, index) => <li key={`${symptom}-${index}`}>{symptom}</li>)}
              </ul>
            ) : <p>Not listed</p>}
          </div>
          <div className="summary-fact">
            <h3><Clock size={16} />Duration</h3>
            <p>{summary.duration || "Not mentioned"}</p>
          </div>
          <div className="summary-fact summary-fact-wide">
            <h3>Additional information</h3>
            <p>{summary.additionalInformation || "Not mentioned"}</p>
          </div>
        </div>
      </section>

      <section className="transcript-section">
        <div className="detail-section-heading">
          <span className="detail-section-icon detail-section-icon-blue"><GlobeHemisphereWest size={20} /></span>
          <div>
            <p className="eyebrow">Transcript</p>
            <h2>Your words</h2>
          </div>
        </div>
        <details className="transcript-disclosure">
          <summary>Original transcript · {material.originalLanguage || "Original language"}</summary>
          <p>{material.originalTranscript || "Transcript unavailable."}</p>
        </details>
        <details className="transcript-disclosure">
          <summary>English translation</summary>
          <p>{material.englishTranscript || "Translation unavailable."}</p>
        </details>
      </section>

      <section className="doctor-report-section">
        <div className="detail-section-heading">
          <span className="detail-section-icon detail-section-icon-purple"><Stethoscope size={20} /></span>
          <div>
            <p className="eyebrow">From your doctor</p>
            <h2>Doctor’s report</h2>
          </div>
        </div>
        {reportLoading ? (
          <div className="inline-loading" role="status"><span className="spinner" />Checking for a report…</div>
        ) : reportError ? (
          <div className="report-error" role="alert">
            <p>{reportError}</p>
            <button className="inline-link-button" onClick={loadReport} type="button">
              <ArrowClockwise size={16} /> Try again
            </button>
          </div>
        ) : report ? (
          <div className="report-content">
            <p className="report-submitted-date"><CalendarBlank size={16} />Submitted {formatDate(report.submittedAt)}</p>
            <div className="report-language-block">
              <span className="eyebrow">In your language · {report.language || material.originalLanguage}</span>
              <p>{report.translatedReport || "Translated report unavailable."}</p>
            </div>
            <details className="transcript-disclosure report-original">
              <summary>Original English report</summary>
              <p>{report.englishReport || "English report unavailable."}</p>
            </details>
          </div>
        ) : (
          <div className="report-pending">
            <span className="pending-clock"><Clock size={19} /></span>
            <div>
              <h3>Your report is not ready yet</h3>
              <p>Your doctor has not submitted a report for this material. It will appear here when available.</p>
            </div>
          </div>
        )}
      </section>
    </article>
  );
}
