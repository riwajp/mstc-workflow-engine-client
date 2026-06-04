import React from "react";
import { Play, UploadCloud, Cpu, Layers, Download, Upload, ArrowLeft, Save, Rocket } from "lucide-react";

interface HeaderProps {
  mode: "design" | "execution";
  setMode: (mode: "design" | "execution") => void;
  onSave: () => void;
  onPublish: () => void;
  validation: { isValid: boolean; errors: any[]; warnings: any[] } | null;
  workflowName: string;
  workflowVersion: string;
  onRenameWorkflow: (name: string) => void;
  onExportJSON: () => void;
  onImportJSON: (workflow: any) => void;
  onBackToDashboard?: () => void;
  onDeploy?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  mode,
  setMode,
  onSave,
  onPublish,
  validation,
  workflowName,
  workflowVersion,
  onRenameWorkflow,
  onExportJSON,
  onImportJSON,
  onBackToDashboard,
  onDeploy,
}) => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [nameFocused, setNameFocused] = React.useState(false);

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        onImportJSON(json);
      } catch {
        alert("Failed to parse workflow JSON file. Please ensure it is a valid workflow specification.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const hasErrors = validation ? !validation.isValid : false;

  const btnGhost: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 7,
    padding: "6px 13px",
    background: "var(--bg-elev)",
    border: "1px solid var(--border)",
    borderRadius: "var(--r-md)",
    color: "var(--text-dim)",
    fontSize: 13,
    fontWeight: 500,
    cursor: "pointer",
    whiteSpace: "nowrap",
  };

  const btnIcon: React.CSSProperties = {
    width: 32,
    height: 32,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    background: "var(--bg-elev)",
    border: "1px solid var(--border)",
    borderRadius: "var(--r-sm)",
    color: "var(--text-dim)",
    cursor: "pointer",
    flexShrink: 0,
  };

  const btnPrimary: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 7,
    padding: "6px 14px",
    background: "var(--green)",
    border: "none",
    borderRadius: "var(--r-md)",
    color: "#11210a",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
    whiteSpace: "nowrap",
  };

  const divider: React.CSSProperties = {
    width: 1,
    height: 22,
    background: "var(--border)",
    flexShrink: 0,
  };

  return (
    <header
      style={{
        height: 56,
        flexShrink: 0,
        borderBottom: "1px solid var(--border)",
        background: "var(--bg-elev)",
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "0 16px",
        userSelect: "none",
        zIndex: 10,
      }}
    >
      {/* Left section */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
        {onBackToDashboard && (
          <button
            onClick={onBackToDashboard}
            style={btnIcon}
            title="Back to Dashboard"
          >
            <ArrowLeft style={{ width: 15, height: 15 }} />
          </button>
        )}

        <div style={divider} />

        {/* Workflow name input */}
        <input
          type="text"
          value={workflowName}
          onChange={(e) => onRenameWorkflow(e.target.value)}
          onFocus={() => setNameFocused(true)}
          onBlur={() => setNameFocused(false)}
          style={{
            background: "transparent",
            border: `1px solid ${nameFocused ? "var(--border-strong)" : "transparent"}`,
            borderRadius: 6,
            fontFamily: "var(--font-heading)",
            fontWeight: 600,
            fontSize: 15,
            color: "var(--text)",
            width: 190,
            padding: "5px 8px",
            outline: "none",
            transition: "border-color 0.15s",
          }}
        />

        {/* Version badge */}
        <span
          style={{
            fontSize: 11,
            fontFamily: "var(--font-mono)",
            fontWeight: 600,
            color: "var(--green)",
            background: "var(--green-dim)",
            padding: "2px 8px",
            borderRadius: 4,
            flexShrink: 0,
          }}
        >
          v{workflowVersion || "1.0.0"}
        </span>
      </div>

      {/* Center: Mode toggle (absolute center via margin auto) */}
      <div style={{ flex: 1, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            display: "inline-flex",
            background: "var(--bg-sunken)",
            border: "1px solid var(--border)",
            borderRadius: "var(--r-md)",
            padding: 4,
            gap: 4,
          }}
        >
          <button
            onClick={() => setMode("design")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              padding: "5px 13px",
              borderRadius: 6,
              border: "none",
              background: mode === "design" ? "var(--bg-card-hover)" : "transparent",
              color: mode === "design" ? "var(--text)" : "var(--text-dim)",
              fontSize: 13,
              fontWeight: 500,
              cursor: "pointer",
              transition: "background 0.15s, color 0.15s",
            }}
          >
            <Layers style={{ width: 14, height: 14 }} />
            Canvas Designer
          </button>
          <button
            onClick={() => setMode("execution")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              padding: "5px 13px",
              borderRadius: 6,
              border: "none",
              background: mode === "execution" ? "var(--bg-card-hover)" : "transparent",
              color: mode === "execution" ? "var(--text)" : "var(--text-dim)",
              fontSize: 13,
              fontWeight: 500,
              cursor: "pointer",
              transition: "background 0.15s, color 0.15s",
            }}
          >
            <Play style={{ width: 14, height: 14 }} />
            Simulations
          </button>
        </div>
      </div>

      {/* Right section */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        {mode === "design" && (
          <>
            <button onClick={handleImportClick} style={btnIcon} title="Import JSON">
              <Download style={{ width: 14, height: 14 }} />
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".json"
              style={{ display: "none" }}
            />
            <button onClick={onExportJSON} style={btnIcon} title="Export JSON">
              <Upload style={{ width: 14, height: 14 }} />
            </button>

            <div style={divider} />

            <button onClick={onSave} style={btnGhost} title="Save Draft">
              <Save style={{ width: 13, height: 13 }} />
              Save Draft
            </button>

            <button
              onClick={onPublish}
              disabled={hasErrors}
              style={{
                ...btnGhost,
                opacity: hasErrors ? 0.45 : 1,
                cursor: hasErrors ? "not-allowed" : "pointer",
              }}
              title="Publish"
            >
              <UploadCloud style={{ width: 13, height: 13 }} />
              Publish
            </button>

            <button
              onClick={onDeploy}
              disabled={hasErrors}
              style={{
                ...btnPrimary,
                opacity: hasErrors ? 0.45 : 1,
                cursor: hasErrors ? "not-allowed" : "pointer",
              }}
              title="Deploy"
            >
              <Rocket style={{ width: 13, height: 13 }} />
              Deploy
            </button>
          </>
        )}

        {mode === "execution" && (
          <span
            style={{
              fontSize: 11,
              fontFamily: "var(--font-mono)",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "var(--green)",
              background: "var(--green-dim)",
              border: "1px solid rgba(121,189,3,0.25)",
              padding: "4px 12px",
              borderRadius: 99,
            }}
          >
            Simulation Room Active
          </span>
        )}
      </div>
    </header>
  );
};
