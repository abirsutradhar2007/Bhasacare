import { ArrowLeft } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import Brand from "../components/Brand.jsx";

export default function NotFoundPage() {
  return (
    <main className="centered-page">
      <section className="message-card">
        <Brand />
        <p className="eyebrow">404 · Page not found</p>
        <h1>This page isn’t here.</h1>
        <p>The address may be incorrect, or the page may have moved.</p>
        <Link className="button button-primary" to="/">
          <ArrowLeft size={18} />
          Return home
        </Link>
      </section>
    </main>
  );
}
