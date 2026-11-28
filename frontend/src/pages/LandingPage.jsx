import {
  ArrowRight,
  CheckCircle,
  Stethoscope,
  Translate,
  User,
  Waveform,
} from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import { useAuth } from "../context/useAuth.js";
import { dashboardPath } from "../utils/navigation.js";

const steps = [
  {
    icon: Waveform,
    title: "Speak naturally",
    description: "Patients describe what they are feeling in the language they know best.",
  },
  {
    icon: Translate,
    title: "Understand clearly",
    description: "Their words are organized and translated to help make care conversations clearer.",
  },
  {
    icon: Stethoscope,
    title: "Respond with care",
    description: "Doctors can review the information and share a response patients can understand.",
  },
];
const copyrightYear = new Date().getFullYear();

export default function LandingPage() {
  const { profile, firebaseUser, error } = useAuth();
  const firebaseSetupMissing =
    !firebaseUser && error.startsWith("Firebase configuration is missing:");

  return (
    <div className="landing-page">
      <header className="site-header">
        <div className="site-header-inner">
          <Brand />
          <nav className="site-nav" aria-label="Main navigation">
            <a href="#how-it-works">How it works</a>
            <Link to="/login">Log in</Link>
            <Link className="button button-small button-primary" to="/register/patient">
              Get started
              <ArrowRight size={17} />
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-dot" /> Care across languages</span>
            <h1>Every patient deserves to be <em>understood.</em></h1>
            <p className="hero-description">
              BhasaCare helps patients share their health concerns in their own
              language, so doctors can listen, understand, and respond with care.
            </p>
            {firebaseSetupMissing && (
              <div className="form-alert form-alert-info setup-alert" role="status">
                Account access needs Firebase configuration. Add the values from
                {" "}<code>.env.example</code> to <code>.env.local</code>.
              </div>
            )}
            <div className="hero-actions">
              {profile ? (
                <Link className="button button-primary" to={dashboardPath(profile.role)}>
                  Open your dashboard
                  <ArrowRight size={18} />
                </Link>
              ) : (
                <>
                  <Link className="button button-primary" to="/register/patient">
                    Get started as a patient
                    <ArrowRight size={18} />
                  </Link>
                  <Link className="button button-outline" to="/register/doctor">
                    Join as a doctor
                  </Link>
                </>
              )}
            </div>
            <div className="hero-assurance">
              <CheckCircle size={17} weight="fill" />
              A clearer conversation starts here
            </div>
          </div>
          <div className="hero-visual" aria-label="Illustration of a translated care conversation">
            <div className="conversation-card">
              <div className="conversation-topline">
                <span className="conversation-status"><span /> Care conversation</span>
                <span className="conversation-language">BN <Translate size={14} /> EN</span>
              </div>
              <div className="conversation-message patient-message">
                <span className="message-label"><User size={15} /> Patient · বাংলা</span>
                <p>আমার কয়েক দিন ধরে জ্বর হচ্ছে।</p>
              </div>
              <div className="translation-rule"><span /></div>
              <div className="conversation-message doctor-message">
                <span className="message-label"><Stethoscope size={15} /> Care summary · English</span>
                <p>Fever for several days</p>
                <div className="summary-tags"><span>Fever</span><span>3 days</span></div>
              </div>
              <div className="conversation-footer">
                <span className="sound-bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
                <span>Patient voice, clearly understood</span>
              </div>
            </div>
            <div className="visual-caption">
              <span className="caption-icon"><Translate size={17} /></span>
              <span><strong>Language is no barrier to care.</strong><small>Speak. Understand. Care.</small></span>
            </div>
          </div>
        </section>

        <section className="how-section" id="how-it-works">
          <div className="section-heading">
            <p className="eyebrow">A simple way to connect</p>
            <h2>From your words to better understanding.</h2>
          </div>
          <div className="step-grid">
            {steps.map(({ icon: Icon, title, description }, index) => (
              <article className="step-card" key={title}>
                <div className="step-number">0{index + 1}</div>
                <span className="step-icon"><Icon size={24} weight="regular" /></span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="entry-section">
          <div>
            <p className="eyebrow">A shared space for better care</p>
            <h2>Start with the role that fits you.</h2>
          </div>
          <div className="entry-cards">
            <Link className="entry-card entry-patient" to="/register/patient">
              <span className="entry-icon"><User size={22} /></span>
              <span><strong>I’m a patient</strong><small>Share your health concerns in your language.</small></span>
              <ArrowRight size={20} />
            </Link>
            <Link className="entry-card entry-doctor" to="/register/doctor">
              <span className="entry-icon"><Stethoscope size={22} /></span>
              <span><strong>I’m a doctor</strong><small>Join BhasaCare to support clearer conversations.</small></span>
              <ArrowRight size={20} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <Brand />
        <span>Thoughtful care, understood everywhere.</span>
        <div><Link to="/login">Log in</Link><span>© {copyrightYear} BhasaCare</span></div>
      </footer>
    </div>
  );
}
