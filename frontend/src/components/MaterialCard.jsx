import { ArrowRight, CalendarBlank, Stethoscope } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { doctorLabel, formatDate } from "../utils/materials.js";

export default function MaterialCard({ material }) {
  return (
    <article className="material-card">
      <div className="material-card-heading">
        <span className="material-status-icon" aria-hidden="true">
          <Stethoscope size={20} />
        </span>
        <div>
          <p className="eyebrow">Chief complaint</p>
          <h2>{material.summary?.chiefComplaint || "Health concern"}</h2>
        </div>
      </div>
      <div className="material-card-meta">
        <span><CalendarBlank size={16} />{formatDate(material.createdAt)}</span>
        <span><Stethoscope size={16} />Doctor: {doctorLabel(material)}</span>
      </div>
      <Link className="material-card-link" to={`/patient/materials/${encodeURIComponent(material.materialId)}`}>
        View details
        <ArrowRight size={17} />
      </Link>
    </article>
  );
}
