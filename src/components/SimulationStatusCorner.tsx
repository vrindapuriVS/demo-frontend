import type { SimulationStep } from "../demo/sstDemoConfig";

type SimulationStatusCornerProps = {
  steps: SimulationStep[];
};

export default function SimulationStatusCorner({ steps }: SimulationStatusCornerProps) {
  const visible = steps.some((s) => s.status !== "pending");
  if (!visible) return null;

  return (
    <div className="simulation-status-corner" role="status" aria-live="polite">
      {steps.map((step) => (
        <div
          key={step.id}
          className={`simulation-status-corner__row simulation-status-corner__row--${step.status}`}
        >
          <span className="simulation-status-corner__icon" aria-hidden="true">
            {step.status === "done" ? (
              <svg viewBox="0 0 24 24" focusable="false">
                <path d="M5 13l4 4L19 7" />
              </svg>
            ) : step.status === "active" ? (
              <span className="simulation-status-corner__spinner" />
            ) : (
              <span className="simulation-status-corner__dot" />
            )}
          </span>
          <span className="simulation-status-corner__label">{step.label}</span>
        </div>
      ))}
    </div>
  );
}
