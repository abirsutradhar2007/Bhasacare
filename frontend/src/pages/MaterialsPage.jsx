import { ArrowRight, FileText, Microphone } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import MaterialCard from "../components/MaterialCard.jsx";
import RequestState from "../components/RequestState.jsx";
import { usePatientMaterials } from "../hooks/usePatientMaterials.js";

export default function MaterialsPage() {
  const { materials, loading, error, reload } = usePatientMaterials();

  return (
    <section className="materials-page">
      <div className="page-heading materials-page-heading">
        <div>
          <p className="eyebrow">Your care history</p>
          <h1>All materials</h1>
          <p>Review the health concerns you’ve shared with your care team.</p>
        </div>
        <Link className="button button-primary" to="/patient/materials/new">
          <Microphone size={19} />
          New recording
          <ArrowRight size={17} />
        </Link>
      </div>

      {!loading && !error && (
        <div className="materials-count">
          <FileText size={17} />
          {materials.length} {materials.length === 1 ? "material" : "materials"}
        </div>
      )}

      <RequestState
        empty={!loading && !error && materials.length === 0}
        error={error}
        loading={loading}
        onRetry={reload}
      >
        {materials.length === 0 ? (
          <div className="patient-empty-state">
            <span className="empty-state-icon"><FileText size={24} /></span>
            <h2>Your materials will appear here</h2>
            <p>When you record a health concern, you’ll be able to review its transcript and summary here.</p>
            <Link className="button button-primary" to="/patient/materials/new">
              <Microphone size={18} />
              Create your first material
            </Link>
          </div>
        ) : (
          <div className="material-card-grid">
            {materials.map((material) => (
              <MaterialCard key={material.materialId} material={material} />
            ))}
          </div>
        )}
      </RequestState>
    </section>
  );
}
