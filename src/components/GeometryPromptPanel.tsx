import { useId, useState } from "react";

type GeometryPromptPanelProps = {
  disabled?: boolean;
  busy?: boolean;
  onRun: (prompt: string, zipFile: File) => void;
};

const ZIP_ACCEPT =
  ".zip,.tgz,.tar,.gz,.tar.gz,application/zip,application/gzip,application/x-gzip,application/x-tar";

export default function GeometryPromptPanel({
  disabled = false,
  busy = false,
  onRun,
}: GeometryPromptPanelProps) {
  const zipInputId = useId();
  const [prompt, setPrompt] = useState("");
  const [zipFile, setZipFile] = useState<File | null>(null);

  const canRun = Boolean(prompt.trim() && zipFile && !disabled && !busy);
  const inputsDisabled = disabled || busy;

  return (
    <div className="geometry-prompt-panel">
      <div className="geometry-prompt-panel__header">
        <span className="geometry-prompt-panel__title">Simulation prompt</span>
        <span className="geometry-prompt-panel__hint">
          Write your prompt here and attach your OpenFOAM case (.zip)
        </span>
      </div>
      <textarea
        className="geometry-prompt-panel__input"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="e.g. Run a SST simulation from 2 to 17 degrees angle of attack and quantify uncertainty."
        disabled={inputsDisabled}
        rows={3}
      />
      <div className="geometry-prompt-panel__actions">
        <input
          id={zipInputId}
          type="file"
          accept={ZIP_ACCEPT}
          className="geometry-prompt-panel__file-input"
          disabled={inputsDisabled}
          onChange={(e) => {
            setZipFile(e.target.files?.[0] ?? null);
          }}
        />
        <label
          htmlFor={inputsDisabled ? undefined : zipInputId}
          className={`geometry-prompt-panel__attach${inputsDisabled ? " geometry-prompt-panel__attach--disabled" : ""}`}
        >
          {zipFile ? zipFile.name : "Attach .zip case"}
        </label>
        {zipFile && (
          <button
            type="button"
            className="geometry-prompt-panel__clear-zip"
            disabled={inputsDisabled}
            onClick={() => {
              setZipFile(null);
              const input = document.getElementById(zipInputId) as HTMLInputElement | null;
              if (input) input.value = "";
            }}
          >
            Remove
          </button>
        )}
        <button
          type="button"
          className="geometry-prompt-panel__run"
          disabled={!canRun}
          onClick={() => {
            if (!zipFile || !prompt.trim()) return;
            onRun(prompt.trim(), zipFile);
          }}
        >
          {busy ? "Running…" : "Run simulation"}
        </button>
      </div>
    </div>
  );
}
