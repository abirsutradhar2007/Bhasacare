import { ArrowLeft } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import Brand from "./Brand.jsx";

export default function AuthFrame({ eyebrow, title, description, children }) {
  return (
    <main className="auth-page">
      <div className="auth-topbar">
        <Brand />
        <Link className="text-link back-link" to="/">
          <ArrowLeft size={17} />
          Back to home
        </Link>
      </div>
      <div className="auth-content">
        <div className="auth-intro">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="auth-description">{description}</p>
        </div>
        <section className="auth-card">{children}</section>
      </div>
      <p className="auth-footnote">Your health information deserves care and privacy.</p>
    </main>
  );
}
