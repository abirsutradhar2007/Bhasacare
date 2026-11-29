import { ArrowRight, LockKey, WarningCircle } from "@phosphor-icons/react";
import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import AuthFrame from "../components/AuthFrame.jsx";
import FormField from "../components/FormField.jsx";
import { useAuth } from "../context/useAuth.js";
import { dashboardPath } from "../utils/navigation.js";
import FeatureServiceStatus, { useFeatureAvailability } from "../components/FeatureServiceStatus.jsx";

export default function LoginPage() {
  const { login, profile, loading } = useAuth();
  const authAvailability = useFeatureAvailability(["firebaseAdmin"]);
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && profile) {
    return <Navigate to={dashboardPath(profile.role)} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (authAvailability.unavailable) {
      setError("Firebase Admin configuration is missing. Sign-in is currently unavailable.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const userProfile = await login({ email: email.trim(), password });
      const destination = location.state?.from?.pathname || dashboardPath(userProfile.role);
      navigate(destination, { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthFrame
      description="Sign in to continue to your BhasaCare account."
      eyebrow="Welcome back"
      title="Log in to BhasaCare"
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <FeatureServiceStatus
          requiredServices={["firebaseAdmin"]}
          className="feature-status-form"
        />
        {error && <div className="form-alert form-alert-error" role="alert"><WarningCircle size={19} />{error}</div>}
        <FormField
          autoComplete="email"
          id="email"
          label="Email address"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          type="email"
          value={email}
        />
        <FormField
          autoComplete="current-password"
          id="password"
          label="Password"
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter your password"
          type="password"
          value={password}
        />
        <button className="button button-primary button-full" disabled={submitting || authAvailability.unavailable} type="submit">
          {submitting ? <span className="spinner spinner-light" /> : <LockKey size={18} />}
          {submitting ? "Signing in…" : "Sign in"}
          {!submitting && <ArrowRight className="button-trailing-icon" size={18} />}
        </button>
      </form>
      <div className="auth-divider"><span>New to BhasaCare?</span></div>
      <div className="auth-register-links">
        <Link to="/register/patient">Create a patient account</Link>
        <Link to="/register/doctor">Register as a doctor</Link>
      </div>
    </AuthFrame>
  );
}
