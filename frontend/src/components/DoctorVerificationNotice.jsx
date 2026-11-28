import { Clock } from "@phosphor-icons/react";

export default function DoctorVerificationNotice() {
  return (
    <section className="verification-banner" role="status">
      <span className="verification-icon"><Clock size={23} /></span>
      <div>
        <p className="eyebrow">Account review</p>
        <h1>Your doctor profile is awaiting verification.</h1>
        <p>
          Doctor services are available after your profile is approved. Your account is saved;
          please check back after it has been reviewed.
        </p>
      </div>
    </section>
  );
}
