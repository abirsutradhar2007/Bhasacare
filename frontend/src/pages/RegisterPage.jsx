import { ArrowRight, CheckCircle, WarningCircle } from "@phosphor-icons/react";
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import AuthFrame from "../components/AuthFrame.jsx";
import FormField from "../components/FormField.jsx";
import { useAuth } from "../context/useAuth.js";
import { dashboardPath } from "../utils/navigation.js";
import FeatureServiceStatus, { useFeatureAvailability } from "../components/FeatureServiceStatus.jsx";

const languages = [
  { value: "bn", label: "বাংলা (Bengali)" },
  { value: "hi", label: "हिन्दी (Hindi)" },
  { value: "en", label: "English" },
];

export default function RegisterPage({ role }) {
  const isDoctor = role === "doctor";
  const authAvailability = useFeatureAvailability(["firebaseAdmin"]);
  const {
    register,
    completeProfile,
    firebaseUser,
    profile,
    profileMissing,
    logout,
  } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("bn");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [profileRetry, setProfileRetry] = useState(false);
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const profilePending = profileRetry || Boolean(firebaseUser && profileMissing && !profile);

  if (profile) {
    return <Navigate to={dashboardPath(profile.role)} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (authAvailability.unavailable) {
      setError("Firebase Admin configuration is missing. Account setup is currently unavailable.");
      return;
    }
    setError("");
    setSubmitting(true);
    const profileFields = { name: name.trim(), role, preferredLanguage };

    try {
      const userProfile = profilePending && firebaseUser
        ? await completeProfile(profileFields)
        : await register({
            ...profileFields,
            email: email.trim(),
            password,
          });

      if (userProfile.role !== role) {
        setError(`This account already has a ${userProfile.role} profile. Please sign in instead.`);
        return;
      }

      navigate(dashboardPath(role), {
        replace: true,
        state: {
          notice: isDoctor
            ? `Your Doctor ID is ${userProfile.publicId}. Your account is awaiting doctor verification.`
            : `Your Patient ID is ${userProfile.publicId}. Save it for your records.`,
        },
      });
    } catch (registrationError) {
      setError(registrationError.message);
      if (registrationError.profilePending) {
        setProfileRetry(true);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSwitchAccount() {
    setError("");
    setSwitchingAccount(true);
    try {
      await logout();
      setEmail("");
      setPassword("");
      setProfileRetry(false);
    } catch {
      setError("Could not sign out. Please try again.");
    } finally {
      setSwitchingAccount(false);
    }
  }

  return (
    <AuthFrame
      description={
        isDoctor
          ? "Create your account to join a more connected care experience."
          : "Create an account to share your health concerns in the language you know best."
      }
      eyebrow={isDoctor ? "Doctor registration" : "Patient registration"}
      title={isDoctor ? "Join BhasaCare" : "Let’s get started"}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <FeatureServiceStatus
          requiredServices={["firebaseAdmin"]}
          className="feature-status-form"
        />
        {isDoctor && (
          <div className="doctor-verification-note">
            <CheckCircle size={19} />
            <span>Doctor accounts are reviewed before access is approved. Your dashboard will remain limited until verification is complete.</span>
          </div>
        )}
        {profilePending && (
          <div className="form-alert form-alert-info" role="status">
            You’re signed in as {firebaseUser?.email || "an existing Firebase account"}.
            Complete its BhasaCare profile below, or use another account.
            <button
              className="button button-outline button-small profile-setup-switch"
              disabled={switchingAccount}
              onClick={handleSwitchAccount}
              type="button"
            >
              {switchingAccount ? "Signing out…" : "Sign out and use another email"}
            </button>
          </div>
        )}
        {error && <div className="form-alert form-alert-error" role="alert"><WarningCircle size={19} />{error}</div>}
        <FormField
          autoComplete="name"
          id="name"
          label="Full name"
          onChange={(event) => setName(event.target.value)}
          placeholder="Your name"
          value={name}
        />
        <FormField
          autoComplete="email"
          disabled={profilePending}
          id="register-email"
          label="Email address"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          type="email"
          value={profilePending ? firebaseUser?.email || email : email}
        />
        {!profilePending && (
          <FormField
            autoComplete="new-password"
            id="register-password"
            label="Password"
            minLength={6}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 6 characters"
            type="password"
            value={password}
          />
        )}
        <div className="form-field">
          <label htmlFor="preferred-language">Preferred language</label>
          <select
            id="preferred-language"
            onChange={(event) => setPreferredLanguage(event.target.value)}
            required
            value={preferredLanguage}
          >
            {languages.map((language) => (
              <option key={language.value} value={language.value}>{language.label}</option>
            ))}
          </select>
          <span className="field-hint">Used for communication and translated reports.</span>
        </div>
        <button
          className="button button-primary button-full"
          disabled={submitting || switchingAccount || authAvailability.unavailable}
          type="submit"
        >
          {submitting ? <span className="spinner spinner-light" /> : <ArrowRight size={18} />}
          {submitting
            ? "Creating account…"
            : profilePending
              ? "Complete profile"
              : isDoctor
                ? "Create doctor account"
                : "Create patient account"}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
      <p className="role-switch">
        {isDoctor ? "Looking for patient registration?" : "Are you a doctor?"}{" "}
        <Link to={isDoctor ? "/register/patient" : "/register/doctor"}>
          {isDoctor ? "Register as a patient" : "Register as a doctor"}
        </Link>
      </p>
    </AuthFrame>
  );
}
