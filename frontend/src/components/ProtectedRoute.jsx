import { ArrowClockwise, SignOut } from "@phosphor-icons/react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import { dashboardPath } from "../utils/navigation.js";

function AccessMessage({ title, children, onRetry, onLogout, profileMissing }) {
  return (
    <main className="centered-page">
      <section className="message-card" aria-live="polite">
        <div className="brand-mark brand-mark-small" aria-hidden="true">B</div>
        <h1>{title}</h1>
        <p>{children}</p>
        <div className="message-actions">
          {profileMissing && (
            <div className="profile-setup-links">
              <Link to="/register/patient">Complete patient setup</Link>
              <Link to="/register/doctor">Complete doctor setup</Link>
            </div>
          )}
          {onRetry && (
            <button className="button button-primary" onClick={onRetry} type="button">
              <ArrowClockwise size={18} />
              Try again
            </button>
          )}
          {onLogout && (
            <button className="button button-secondary" onClick={onLogout} type="button">
              <SignOut size={18} />
              Sign out
            </button>
          )}
        </div>
      </section>
    </main>
  );
}

export default function ProtectedRoute({ role, children }) {
  const location = useLocation();
  const { firebaseUser, profile, loading, error, profileMissing, logout, refreshProfile } = useAuth();

  if (loading) {
    return (
      <main className="centered-page">
        <div className="loading-indicator" role="status">
          <span className="spinner" />
          <span>Checking your account…</span>
        </div>
      </main>
    );
  }

  if (!firebaseUser) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!profile) {
    return (
      <AccessMessage
        title={profileMissing ? "Finish setting up your account" : "We couldn’t load your profile"}
        onRetry={refreshProfile}
        onLogout={logout}
        profileMissing={profileMissing}
      >
        {profileMissing
          ? "Your sign-in is active, but there is no BhasaCare profile yet. Return to registration to complete setup."
          : error || "Please check your connection and try again."}
      </AccessMessage>
    );
  }

  if (profile.role !== role) {
    return <Navigate to={dashboardPath(profile.role)} replace />;
  }

  return children || <Outlet />;
}
