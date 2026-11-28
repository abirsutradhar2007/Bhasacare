import { Heartbeat } from "@phosphor-icons/react";
import { Link } from "react-router-dom";

export default function Brand({ href = "/", light = false }) {
  const content = (
    <>
      <span className="brand-symbol" aria-hidden="true">
        <Heartbeat size={24} weight="bold" />
      </span>
      <span className={light ? "brand-name brand-name-light" : "brand-name"}>
        BhasaCare
      </span>
    </>
  );

  return href ? (
    <Link className="brand" to={href} aria-label="BhasaCare home">
      {content}
    </Link>
  ) : (
    <span className="brand">{content}</span>
  );
}
