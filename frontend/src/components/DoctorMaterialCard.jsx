import {
  ArrowRight,
  CalendarBlank,
  Clock,
  FileText,
  User,
} from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { formatDate } from "../utils/materials.js";

export default function DoctorMaterialCard({ material }) {
  const symptoms = Array.isArray(material.summary?.symptoms)
    ? material.summary.symptoms
    : [];
  const patientLabel = material.patientPublicId || "Patient ID unavailable";
  const reportStatus = material.reportStatus === "submitted"
    ? "Report submitted"
    : material.reportStatus === "pending"
      ? "Report pending"
      : "Report status unavailable";

  return (
    <article className="material-card doctor-material-card">
      <div className="material-card-heading">
        <span className="material-status-icon" aria-hidden="true">
          <FileText size={20} />
        </span>
        <div>
          <p className="eyebrow">Chief complaint</p>
          <h2>{material.summary?.chiefComplaint || "Health concern"}</h2>
        </div>
      </div>

      <div className="doctor-symptoms-preview">
        <span className="eyebrow">Symptoms</span>
        {symptoms.length ? (
          <ul className="symptom-list">
            {symptoms.slice(0, 3).map((symptom, index) => (
              <li key={`${symptom}-${index}`}>{symptom}</li>
            ))}
            {symptoms.length > 3 && <li>+{symptoms.length - 3} more</li>}
          </ul>
        ) : (
          <p>Not listed</p>
        )}
      </div>

      <div className="material-card-meta doctor-material-meta">
        <span><User size={16} />Patient: {patientLabel}</span>
        <span><CalendarBlank size={16} />{formatDate(material.createdAt)}</span>
        <span><Clock size={16} />{reportStatus}</span>
      </div>

      <Link
        className="material-card-link"
        to={`/doctor/materials/${encodeURIComponent(material.materialId)}`}
      >
        View material
        <ArrowRight size={17} />
      </Link>
    </article>
  );
}
