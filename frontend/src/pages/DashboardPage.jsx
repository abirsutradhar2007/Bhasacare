import {
  ArrowRight,
  Clock,
  FileText,
  Microphone,
  Stethoscope,
  Translate,
  User,
  Waveform,
} from "@phosphor-icons/react";
import { Link, useLocation } from "react-router-dom";
import MaterialCard from "../components/MaterialCard.jsx";
import RequestState from "../components/RequestState.jsx";
import DoctorMaterialCard from "../components/DoctorMaterialCard.jsx";
import DoctorVerificationNotice from "../components/DoctorVerificationNotice.jsx";
import VoiceTranslator from "../components/VoiceTranslator.jsx";
import { useAuth } from "../context/useAuth.js";
import { useDoctorMaterials } from "../hooks/useDoctorMaterials.js";
import { usePatientMaterials } from "../hooks/usePatientMaterials.js";
import SystemServiceStatus from "../components/SystemServiceStatus.jsx";
import FeatureServiceStatus, { useFeatureAvailability } from "../components/FeatureServiceStatus.jsx";

export default function DashboardPage({ role }) {
  return role === "doctor" ? <DoctorDashboardPage /> : <PatientDashboardPage />;
}

function PatientDashboardPage() {
  const { profile } = useAuth();
  const location = useLocation();
  const { materials, loading, error, reload } = usePatientMaterials();
  const materialAvailability = useFeatureAvailability(["groq", "deepl", "gemini"]);
  const name = profile?.name?.split(" ")[0] || "there";

  return (
    <div className="dashboard-page">
      {location.state?.notice && <div className="welcome-notice" role="status">{location.state.notice}</div>}
      <section className="dashboard-welcome">
        <div>
          <p className="eyebrow">Patient space</p>
          <h1>Welcome, {name}.</h1>
          <p className="dashboard-public-id">
            Patient ID: <strong>{profile?.publicId || "Not available"}</strong>
          </p>
          <p>Your care space is ready. You can update your profile at any time.</p>
        </div>
        <span className="welcome-illustration" aria-hidden="true"><Waveform size={38} /></span>
      </section>

      <div className="patient-dashboard-actions">
        <Link
          className="button button-primary"
          onClick={(event) => {
            if (materialAvailability.unavailable) event.preventDefault();
          }}
          aria-disabled={materialAvailability.unavailable}
          to="/patient/materials/new"
        >
          <Microphone size={19} />
          {materialAvailability.unavailable ? "Generate Material — Unavailable" : "Create a new material"}
          <ArrowRight size={17} />
        </Link>
        <Link className="button button-outline" to="/patient/materials">
          <FileText size={18} />
          All materials
        </Link>
      </div>

      <FeatureServiceStatus
        requiredServices={["groq", "deepl", "gemini"]}
        className="dashboard-feature-status"
      />

      <VoiceTranslator preferredLanguage={profile?.preferredLanguage} />
      <SystemServiceStatus />

      <section className="patient-dashboard-stats" aria-label="Patient overview">
        <article className="dashboard-stat-card">
          <span className="dashboard-card-icon"><FileText size={21} /></span>
          <div>
            <p className="eyebrow">Generated materials</p>
            <strong>{loading || error ? "—" : materials.length}</strong>
            <small>Total saved to your care record</small>
          </div>
        </article>
        <article className="dashboard-stat-card">
          <span className="dashboard-card-icon"><Translate size={21} /></span>
          <div>
            <p className="eyebrow">Preferred language</p>
            <strong>{profile?.preferredLanguage || "Not set"}</strong>
            <small>Used when preparing your reports</small>
          </div>
        </article>
      </section>

      <section className="recent-materials-section">
        <div className="section-title-row">
          <div>
            <p className="eyebrow">Your care history</p>
            <h2>Recent materials</h2>
          </div>
          <Link className="inline-link" to="/patient/materials">
            View all <ArrowRight size={16} />
          </Link>
        </div>
        <RequestState
          empty={!loading && !error && materials.length === 0}
          error={error}
          loading={loading}
          onRetry={reload}
        >
          {materials.length === 0 ? (
            <div className="patient-empty-state">
              <span className="empty-state-icon"><Waveform size={24} /></span>
              <h3>No materials yet</h3>
              <p>Record a short description of your health concern to create your first material.</p>
              <Link className="inline-link" to="/patient/materials/new">
                Make a recording <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="material-card-grid">
              {materials.slice(0, 3).map((material) => (
                <MaterialCard key={material.materialId} material={material} />
              ))}
            </div>
          )}
        </RequestState>
      </section>

      <Link className="dashboard-profile-link" to="/patient/profile">
        <User size={17} />
        View your profile
        <ArrowRight size={16} />
      </Link>
    </div>
  );
}

function DoctorDashboardPage() {
  const { profile } = useAuth();
  const location = useLocation();

  return (
    <div className="dashboard-page">
      {location.state?.notice && <div className="welcome-notice" role="status">{location.state.notice}</div>}
      {profile?.approved !== true ? (
        <DoctorVerificationNotice />
      ) : (
        <ApprovedDoctorDashboardPage profile={profile} />
      )}
      <div className="dashboard-grid doctor-dashboard-profile">
        <article className="dashboard-card dashboard-card-main">
          <span className="dashboard-card-icon"><User size={21} /></span>
          <p className="eyebrow">Your account</p>
          <h2>{profile?.name}</h2>
          <p>Role: Doctor · Verification: {profile?.approved ? "Approved" : "Pending review"}</p>
          <Link className="inline-link" to="/doctor/profile">
            View profile <ArrowRight size={16} />
          </Link>
        </article>
      </div>
    </div>
  );
}

function ApprovedDoctorDashboardPage({ profile }) {
  const { materials, loading, error, reload } = useDoctorMaterials();
  const name = profile?.name?.split(" ")[0] || "Doctor";
  const pendingReports = materials.filter(
    (material) => material.reportStatus === "pending",
  ).length;

  return (
    <>
      <section className="dashboard-welcome">
        <div>
          <p className="eyebrow">Doctor workspace</p>
          <h1>Welcome, Dr. {name}.</h1>
          <p className="dashboard-public-id">Doctor ID: <strong>{profile?.publicId || "Not available"}</strong></p>
          <p>Review assigned patient materials and submit reports in English.</p>
        </div>
        <span className="welcome-illustration" aria-hidden="true"><Stethoscope size={38} /></span>
      </section>

      <FeatureServiceStatus
        requiredServices={["deepl"]}
        className="dashboard-feature-status"
      />

      <SystemServiceStatus />

      <div className="patient-dashboard-stats doctor-dashboard-stats" aria-label="Doctor overview">
        <article className="dashboard-stat-card">
          <span className="dashboard-card-icon"><FileText size={21} /></span>
          <div>
            <p className="eyebrow">Assigned materials</p>
            <strong>{loading || error ? "—" : materials.length}</strong>
            <small>Assigned to your doctor account</small>
          </div>
        </article>
        <article className="dashboard-stat-card">
          <span className="dashboard-card-icon"><Clock size={21} /></span>
          <div>
            <p className="eyebrow">Pending reports</p>
            <strong>{loading || error ? "—" : pendingReports}</strong>
            <small>Assigned materials waiting for your report</small>
          </div>
        </article>
      </div>

      <section className="recent-materials-section">
        <div className="section-title-row">
          <div>
            <p className="eyebrow">Patient care</p>
            <h2>Recent assigned materials</h2>
          </div>
          <Link className="inline-link" to="/doctor/materials">
            View all <ArrowRight size={16} />
          </Link>
        </div>
        <RequestState
          empty={!loading && !error && materials.length === 0}
          error={error}
          loading={loading}
          onRetry={reload}
        >
          {materials.length === 0 ? (
            <div className="patient-empty-state">
              <span className="empty-state-icon"><FileText size={24} /></span>
              <h3>No assigned materials yet</h3>
              <p>Materials assigned to your doctor account will appear here.</p>
              <Link className="inline-link" to="/doctor/materials">
                Open assigned materials <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="material-card-grid">
              {materials.slice(0, 3).map((material) => (
                <DoctorMaterialCard key={material.materialId} material={material} />
              ))}
            </div>
          )}
        </RequestState>
      </section>
    </>
  );
}
