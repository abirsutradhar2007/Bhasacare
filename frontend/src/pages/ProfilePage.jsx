import {
  CheckCircle,
  Copy,
  IdentificationCard,
  Translate,
  UserCircle,
} from "@phosphor-icons/react";
import { useState } from "react";
import { useAuth } from "../context/useAuth.js";

export default function ProfilePage() {
  const { profile, firebaseUser } = useAuth();
  const [copyMessage, setCopyMessage] = useState("");

  async function copyPublicId() {
    if (!profile?.publicId) {
      return;
    }

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is unavailable");
      }
      await navigator.clipboard.writeText(profile.publicId);
      setCopyMessage("Public ID copied.");
    } catch {
      setCopyMessage("Could not copy automatically. Select the ID and copy it manually.");
    }
  }

  return (
    <section className="profile-page">
      <div className="page-heading">
        <p className="eyebrow">Your account</p>
        <h1>Profile</h1>
        <p>These details are associated with your BhasaCare account.</p>
      </div>
      <div className="profile-card">
        <div className="profile-avatar"><UserCircle size={34} /></div>
        <div className="profile-details">
          <div className="profile-row">
            <span className="profile-row-icon"><IdentificationCard size={19} /></span>
            <div><small>Full name</small><strong>{profile?.name || "Not provided"}</strong></div>
          </div>
          <div className="profile-row profile-public-id-row">
            <span className="profile-row-icon"><IdentificationCard size={19} /></span>
            <div className="profile-public-id-value">
              <small>{profile?.role === "doctor" ? "Doctor ID" : "Patient ID"}</small>
              <strong>{profile?.publicId || "Not available"}</strong>
            </div>
            {profile?.publicId && (
              <button
                className="button button-secondary button-small"
                onClick={copyPublicId}
                type="button"
              >
                {copyMessage === "Public ID copied."
                  ? <CheckCircle size={16} />
                  : <Copy size={16} />}
                {copyMessage === "Public ID copied." ? "Copied" : "Copy ID"}
              </button>
            )}
          </div>
          <div className="profile-row">
            <span className="profile-row-icon"><span className="at-sign">@</span></span>
            <div><small>Email address</small><strong>{firebaseUser?.email || "Not available"}</strong></div>
          </div>
          <div className="profile-row">
            <span className="profile-row-icon"><Translate size={19} /></span>
            <div><small>Preferred language</small><strong>{profile?.preferredLanguage || "Not provided"}</strong></div>
          </div>
          <div className="profile-row">
            <span className="profile-row-icon"><UserCircle size={19} /></span>
            <div><small>Account role</small><strong>{profile?.role === "doctor" ? "Doctor" : "Patient"}</strong></div>
          </div>
          {profile?.role === "doctor" && (
            <div className="profile-row">
              <span className="profile-row-icon"><span className="status-dot" /></span>
              <div><small>Verification status</small><strong>{profile.approved ? "Approved" : "Pending review"}</strong></div>
            </div>
          )}
          {copyMessage && <p className="public-id-copy-message" role="status">{copyMessage}</p>}
        </div>
      </div>
    </section>
  );
}
