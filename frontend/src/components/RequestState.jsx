import { ArrowClockwise, WarningCircle } from "@phosphor-icons/react";

export default function RequestState({ loading, error, onRetry, empty = false, children }) {
  if (loading) {
    return (
      <div className="request-state" role="status">
        <span className="spinner" />
        <span>Loading your materials…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="request-state request-state-error" role="alert">
        <WarningCircle size={23} />
        <p>{error}</p>
        {onRetry && (
          <button className="button button-secondary" onClick={onRetry} type="button">
            <ArrowClockwise size={17} />
            Try again
          </button>
        )}
      </div>
    );
  }

  if (empty) {
    return <div className="request-state request-state-empty">{children}</div>;
  }

  return children;
}
