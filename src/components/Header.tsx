import React from "react";
import { Play, UploadCloud, Cpu, Eye, Download, Upload, ArrowLeft } from "lucide-react";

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
      } catch (err) {
        alert("Failed to parse workflow JSON file. Please ensure it is a valid workflow specification.");
      }
    };
    reader.readAsText(file);
    e.target.value = ""; // reset
  };
  return (
    <header className="h-16 px-6 bg-zinc-950 border-b border-zinc-900 flex items-center justify-between z-10 select-none">
      {/* Brand logo & title */}
      <div className="flex items-center space-x-3">
        {onBackToDashboard && (
          <button
            onClick={onBackToDashboard}
            className="flex items-center space-x-1.5 text-zinc-400 hover:text-font-white bg-zinc-900 hover:bg-zinc-850 border border-zinc-850 px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer mr-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>
        )}
        <div className="bg-brand-green/10 p-2 rounded-lg border border-brand-green/20">
          <Cpu className="w-4 h-4 text-brand-green" />
        </div>
        <div className="flex items-center space-x-2">
          <input
            type="text"
            value={workflowName}
            onChange={(e) => onRenameWorkflow(e.target.value)}
            className="text-sm font-semibold text-font-white bg-transparent border-b border-transparent hover:border-zinc-800 focus:border-brand-green/40 focus:outline-none transition-all px-1"
          />
          <span className="text-[9px] bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded font-mono text-zinc-500 font-bold uppercase tracking-wider">
            v{workflowVersion || "1.0.0"}
          </span>
        </div>
      </div>

      {/* Mode selectors */}
      <div className="flex bg-zinc-900/60 p-0.5 rounded-lg border border-zinc-800/80 space-x-0.5">
        <button
          onClick={() => setMode("design")}
          className={`flex items-center space-x-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all ${
            mode === "design"
              ? "bg-zinc-800 text-font-white shadow-sm shadow-black/30 border border-zinc-700/30"
              : "text-zinc-400 hover:text-font-white"
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Canvas Designer</span>
        </button>
        <button
          onClick={() => setMode("execution")}
          className={`flex items-center space-x-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all ${
            mode === "execution"
              ? "bg-zinc-800 text-font-white shadow-sm shadow-black/30 border border-zinc-700/30"
              : "text-zinc-400 hover:text-font-white"
          }`}
        >
          <Play className="w-3.5 h-3.5" />
          <span>Simulations</span>
        </button>
      </div>

      {/* Action buttons */}
      <div className="flex items-center space-x-3">
        {mode === "design" && (
          <>
            <button
              onClick={handleImportClick}
              className="flex items-center justify-center text-zinc-500 hover:text-font-white bg-zinc-900/50 hover:bg-zinc-800/80 border border-zinc-850 p-1.5 rounded-lg transition-all cursor-pointer"
              title="Import JSON"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".json"
              className="hidden"
            />
            <button
              onClick={onExportJSON}
              className="flex items-center justify-center text-zinc-500 hover:text-font-white bg-zinc-900/50 hover:bg-zinc-800/80 border border-zinc-850 p-1.5 rounded-lg transition-all cursor-pointer"
              title="Export JSON"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <div className="h-4 w-px bg-zinc-800" />
            <button
              onClick={onSave}
              className="bg-zinc-900 hover:bg-zinc-850 text-zinc-300 hover:text-font-white border border-zinc-800 hover:border-zinc-750 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer"
            >
              Save Draft
            </button>
            <button
              onClick={onPublish}
              disabled={validation ? !validation.isValid : false}
              className="flex items-center space-x-1.5 bg-brand-green hover:bg-brand-green/90 disabled:bg-zinc-800 text-font-black disabled:text-zinc-650 font-bold px-3.5 py-1.5 rounded-lg text-xs transition-all shadow-md shadow-brand-green/10 disabled:shadow-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5 shrink-0" />
              <span>Publish</span>
            </button>
            <button
              onClick={onDeploy}
              disabled={validation ? !validation.isValid : false}
              className="flex items-center space-x-1.5 bg-sky-500 hover:bg-sky-400 disabled:bg-zinc-800 text-font-black disabled:text-zinc-650 font-bold px-3.5 py-1.5 rounded-lg text-xs transition-all shadow-md shadow-sky-500/10 disabled:shadow-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5 shrink-0" />
              <span>Deploy</span>
            </button>
          </>
        )}
        {mode === "execution" && (
          <span className="text-[10px] bg-brand-green/5 text-brand-green border border-brand-green/20 px-2.5 py-1 rounded-full font-mono font-bold tracking-widest uppercase">
            Simulation Room Active
          </span>
        )}
      </div>
    </header>
  );
};
