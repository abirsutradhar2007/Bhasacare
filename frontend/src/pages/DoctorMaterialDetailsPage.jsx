import {
  ArrowClockwise,
  ArrowLeft,
  CalendarBlank,
  CheckCircle,
  Clock,
  FileText,
  GlobeHemisphereWest,
  PaperPlaneTilt,
  User,
  WarningCircle,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import DoctorVerificationNotice from "../components/DoctorVerificationNotice.jsx";
import { useAuth } from "../context/useAuth.js";
import { useAuthenticatedApi } from "../hooks/usePatientApi.js";
import { formatDate } from "../utils/materials.js";
import FeatureServiceStatus, { useFeatureAvailability } from "../components/FeatureServiceStatus.jsx";

export default function DoctorMaterialDetailsPage() {
  const { profile } = useAuth();

  if (profile?.approved !== true) {
    return (
      <section className="doctor-material-details-page">
        <DoctorVerificationNotice />
      </section>
    );
  }

  return <ApprovedDoctorMaterialDetailsPage />;
}

function ApprovedDoctorMaterialDetailsPage() {
  const { materialId } = useParams();
  const request = useAuthenticatedApi();
  const reportAvailability = useFeatureAvailability(["deepl"]);
  const [material, setMaterial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reportText, setReportText] = useState("");
  const [reportError, setReportError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const loadMaterial = useCallback(async () => {
    setLoading(true);
    setError("");
    setMaterial(null);

    try {
      const response = await request(
        `/api/v1/doctor/materials/${encodeURIComponent(materialId)}`,
      );
      if (
        response?.success !== true ||
        !response.data ||
        typeof response.data !== "object"
      ) {
        throw new Error("The server returned an invalid material response.");
      }
      setMaterial(response.data);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [materialId, request]);

  useEffect(() => {
    loadMaterial();
  }, [loadMaterial]);

  async function handleSubmitReport(event) {
    event.preventDefault();
    const englishReport = reportText.trim();
    if (reportAvailability.unavailable) {
      setReportError("DeepL API key is not set. Translated report submission is currently unavailable.");
      return;
    }

    if (!englishReport) {
      setReportError("Enter a report in English before submitting.");
      return;
    }
    if (submittingRef.current) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setReportError("");
    setSuccessMessage("");

    try {
      const response = await request(
        `/api/v1/doctor/materials/${encodeURIComponent(materialId)}/report`,
        {
          method: "POST",
          body: { englishReport },
        },
      );
      const savedReport = response?.data?.report;
      if (
        response?.success !== true ||
        !savedReport ||
        typeof savedReport.englishReport !== "string" ||
        typeof savedReport.translatedReport !== "string"
      ) {
        throw new Error("The server returned an invalid saved report response.");
      }

      setMaterial((current) => ({ ...current, report: savedReport }));
      setSuccessMessage(response.message || "Report submitted successfully.");
    } catch (submitError) {
      setReportError(submitError.message);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="request-state" role="status">
        <span className="spinner" />
        <span>Loading assigned material…</span>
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
          <Link className="button button-primary" to="/doctor/materials">
            <ArrowLeft size={17} />
            Assigned materials
          </Link>
        </div>
      </div>
    );
  }

  const summary = material.summary || {};
  const symptoms = Array.isArray(summary.symptoms) ? summary.symptoms : [];
  const report = material.report ?? null;

  return (
    <article className="material-details-page doctor-material-details-page">
      <Link className="text-link detail-back-link" to="/doctor/materials">
        <ArrowLeft size={17} />
        Assigned materials
      </Link>

      <header className="material-detail-header">
        <div>
          <p className="eyebrow">Patient material</p>
          <h1>{summary.chiefComplaint || "Health concern"}</h1>
        </div>
        <span className="detail-date"><CalendarBlank size={17} />{formatDate(material.createdAt)}</span>
      </header>

      <div className="material-detail-meta">
        <span><User size={17} />Patient ID: {material.patientPublicId || "Not provided"}</span>
        <span><GlobeHemisphereWest size={17} />Original language: {material.originalLanguage || "Not specified"}</span>
        <span>
          <GlobeHemisphereWest size={17} />
          Preferred language: {material.patientPreferredLanguage || "Not provided"}
        </span>
      </div>

      <section className="detail-summary-card">
        <div className="detail-section-heading">
          <span className="detail-section-icon"><CheckCircle size={20} /></span>
          <div>
            <p className="eyebrow">AI-generated summary</p>
            <h2>Clinical overview</h2>
          </div>
        </div>
        <div className="summary-facts">
          <div className="summary-fact">
            <h3>Chief complaint</h3>
            <p>{summary.chiefComplaint || "Not provided"}</p>
          </div>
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
            <p className="eyebrow">Patient transcript</p>
            <h2>Recorded description</h2>
          </div>
        </div>
        <details className="transcript-disclosure">
          <summary>Original transcript · {material.originalLanguage || "Original language"}</summary>
          <p>{material.originalTranscript || "Transcript unavailable."}</p>
        </details>
        <details className="transcript-disclosure" open>
          <summary>English translation</summary>
          <p>{material.englishTranscript || "Translation unavailable."}</p>
        </details>
      </section>

      <section className="doctor-report-section doctor-report-editor">
        <div className="detail-section-heading">
          <span className="detail-section-icon detail-section-icon-purple"><FileText size={20} /></span>
          <div>
            <p className="eyebrow">Doctor’s report</p>
            <h2>{report ? "Report submitted" : "Write a report"}</h2>
          </div>
        </div>

        {successMessage && <div className="welcome-notice" role="status">{successMessage}</div>}

        {report ? (
          <div className="report-content">
            <p className="report-submitted-date">
              <CalendarBlank size={16} />
              Submitted {formatDate(report.submittedAt)}
            </p>
            <div className="report-language-block">
              <span className="eyebrow">English report</span>
              <p>{report.englishReport || "English report unavailable."}</p>
            </div>
            <div className="report-language-block">
              <span className="eyebrow">Translated report · {report.language || "Language not provided"}</span>
              <p>{report.translatedReport || "Translated report unavailable."}</p>
            </div>
          </div>
        ) : (
          <form className="doctor-report-form" onSubmit={handleSubmitReport}>
            <FeatureServiceStatus
              requiredServices={["deepl"]}
              className="feature-status-form"
            />
            <label className="doctor-report-label" htmlFor="doctor-report">
              Report in English
            </label>
            <textarea
              autoComplete="off"
              id="doctor-report"
              onChange={(event) => {
                setReportText(event.target.value);
                setReportError("");
              }}
              placeholder="Write your report in English…"
              required
              rows={7}
              value={reportText}
            />
            <div className="doctor-report-preview" aria-live="polite">
              <div className="detail-section-heading">
                <span className="detail-section-icon detail-section-icon-blue"><FileText size={19} /></span>
                <div>
                  <p className="eyebrow">Preview</p>
                  <h3>English report</h3>
                </div>
              </div>
              <p className="doctor-report-preview-text">
                {reportText.trim() || "Your report preview will appear here as you write."}
              </p>
            </div>
            {reportError && (
              <div className="form-alert form-alert-error" role="alert">
                <WarningCircle size={19} />
                {reportError}
              </div>
            )}
            <div className="doctor-report-actions">
              <p>The backend will translate your report into the patient’s language.</p>
              <button
                className="button button-primary"
                disabled={submitting || !reportText.trim() || reportAvailability.unavailable}
                type="submit"
              >
                {submitting ? <span className="spinner spinner-light" /> : <PaperPlaneTilt size={18} />}
                {submitting ? "Submitting…" : "Submit report"}
              </button>
            </div>
          </form>
        )}
      </section>
    </article>
  );
}
