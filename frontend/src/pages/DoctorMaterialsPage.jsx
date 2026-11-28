import { ArrowRight, FileText } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import DoctorMaterialCard from "../components/DoctorMaterialCard.jsx";
import DoctorVerificationNotice from "../components/DoctorVerificationNotice.jsx";
import RequestState from "../components/RequestState.jsx";
import { useAuth } from "../context/useAuth.js";
import { useDoctorMaterials } from "../hooks/useDoctorMaterials.js";

export default function DoctorMaterialsPage() {
  const { profile } = useAuth();

  if (profile?.approved !== true) {
    return (
      <section className="doctor-materials-page">
        <DoctorVerificationNotice />
      </section>
    );
  }

  return <ApprovedDoctorMaterialsPage />;
}

function ApprovedDoctorMaterialsPage() {
  const { materials, loading, error, reload } = useDoctorMaterials();

  return (
    <section className="materials-page doctor-materials-page">
      <div className="page-heading materials-page-heading">
        <div>
          <p className="eyebrow">Doctor workspace</p>
          <h1>Assigned materials</h1>
          <p>Review health concerns assigned to your account.</p>
        </div>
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
            <h2>No assigned materials yet</h2>
            <p>Materials assigned to your doctor account will appear here.</p>
            <Link className="inline-link" to="/doctor">
              Back to dashboard <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="material-card-grid">
            {materials.map((material) => (
              <DoctorMaterialCard key={material.materialId} material={material} />
            ))}
          </div>
        )}
      </RequestState>
    </section>
  );
}
