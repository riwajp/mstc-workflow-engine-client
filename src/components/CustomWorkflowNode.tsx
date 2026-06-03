import React from "react";
import { Handle, Position } from "@xyflow/react";
import { Wallet, Brain, Shield, UserCheck, CheckCircle, XCircle, AlertTriangle, Cpu } from "lucide-react";

const getIcon = (category: string) => {
  switch (category) {
    case "Banking":
      return <Wallet className="w-4 h-4 text-emerald-400" />;
    case "AI":
      return <Brain className="w-4 h-4 text-violet-400" />;
    case "Compliance":
      return <Shield className="w-4 h-4 text-amber-400" />;
    case "Human Review":
      return <UserCheck className="w-4 h-4 text-sky-400" />;
    default:
      return <Cpu className="w-4 h-4 text-zinc-400" />;
  }
};

const getCategoryColor = (category: string) => {
  switch (category) {
    case "Banking":
      return "border-emerald-500/30 text-emerald-400 bg-emerald-500/5";
    case "AI":
      return "border-violet-500/30 text-violet-400 bg-violet-500/5";
    case "Compliance":
      return "border-amber-500/30 text-amber-400 bg-amber-500/5";
    case "Human Review":
      return "border-sky-500/30 text-sky-400 bg-sky-500/5";
    default:
      return "border-zinc-500/30 text-zinc-400 bg-zinc-500/5";
  }
};

export const CustomWorkflowNode: React.FC<any> = ({ data, selected }) => {
  const { label, name, nodeDefinitionId, status, category, isStartNode, isEndNode, isStepModeActive } = data;
  
  // Determine node border glow and styles based on state
  let statusBorderClass = "border-zinc-800 hover:border-zinc-700";
  let statusGlowClass = "shadow-lg shadow-black/20";
  let statusBadge = null;

  if (status === "completed") {
    statusBorderClass = "border-green-500 shadow-green-500/10";
    statusGlowClass = "shadow-[0_0_15px_rgba(34,197,94,0.15)]";
    statusBadge = (
      <span className="flex items-center space-x-0.5 text-[8px] bg-green-950/60 text-green-400 px-1 py-0.2 rounded border border-green-800/40">
        <CheckCircle className="w-2.5 h-2.5 text-green-400" />
        <span>Done</span>
      </span>
    );
  } else if (status === "failed") {
    statusBorderClass = "border-red-500 shadow-red-500/10";
    statusGlowClass = "shadow-[0_0_15px_rgba(239,68,68,0.15)]";
    statusBadge = (
      <span className="flex items-center space-x-0.5 text-[8px] bg-red-950/60 text-red-400 px-1 py-0.2 rounded border border-red-800/40">
        <XCircle className="w-2.5 h-2.5 text-red-400" />
        <span>Failed</span>
      </span>
    );
  } else if (status === "running") {
    statusBorderClass = "border-blue-500 animate-pulse";
    statusGlowClass = "shadow-[0_0_15px_rgba(59,130,246,0.25)]";
    statusBadge = (
      <span className="flex items-center space-x-0.5 text-[8px] bg-blue-950/60 text-blue-400 px-1 py-0.2 rounded border border-blue-800/40 animate-pulse">
        <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-ping mr-0.5" />
        <span>Running</span>
      </span>
    );
  } else if (status === "awaiting_approval") {
    statusBorderClass = "border-amber-500 animate-bounce";
    statusGlowClass = "shadow-[0_0_20px_rgba(245,158,11,0.3)]";
    statusBadge = (
      <span className="flex items-center space-x-0.5 text-[8px] bg-amber-950/60 text-amber-400 px-1 py-0.2 rounded border border-amber-800/40">
        <AlertTriangle className="w-2.5 h-2.5 text-amber-500 animate-pulse" />
        <span>Gated</span>
      </span>
    );
  } else if (status === "ready") {
    statusBorderClass = "border-amber-400 shadow-amber-400/20 ring-2 ring-amber-400/70";
    statusGlowClass = "shadow-[0_0_20px_rgba(251,191,36,0.35)] animate-pulse";
    statusBadge = (
      <span className="flex items-center space-x-0.5 text-[8px] bg-amber-950/60 text-amber-300 px-1.5 py-0.5 rounded border border-amber-800/40 font-mono uppercase tracking-wider font-semibold">
        <div className="w-1 h-1 bg-amber-400 rounded-full mr-1 inline-block animate-ping" />
        <span>Ready</span>
      </span>
    );
  } else if (status === "cancelled") {
    statusBorderClass = "border-zinc-700 opacity-60";
    statusBadge = (
      <span className="text-[8px] bg-zinc-900 text-zinc-500 px-1 py-0.2 rounded border border-zinc-800">
        Cancelled
      </span>
    );
  }

  // Apply role borders as defaults in design mode (when status is pending)
  if (status === "pending" || !status) {
    if (isStartNode && nodeDefinitionId === "NODE-TRIGGER") {
      statusBorderClass = "border-emerald-500/80";
      statusGlowClass = "shadow-[0_0_15px_rgba(16,185,129,0.25)]";
    } else if (isEndNode) {
      statusBorderClass = "border-rose-500/80";
      statusGlowClass = "shadow-[0_0_15px_rgba(244,63,94,0.25)]";
    }
  }

  // Floating flag badge at top left of node
  let roleMarkerBadge = null;
  if (isStartNode && nodeDefinitionId === "NODE-TRIGGER") {
    roleMarkerBadge = (
      <div className="absolute -top-2.5 left-4 px-2.5 py-0.5 bg-emerald-500 text-zinc-950 font-bold uppercase tracking-wider text-[8px] rounded-full shadow-[0_0_12px_rgba(16,185,129,0.6)] border border-emerald-400 font-mono z-20 select-none">
        START
      </div>
    );
  } else if (isEndNode) {
    roleMarkerBadge = (
      <div className="absolute -top-2.5 left-4 px-2.5 py-0.5 bg-rose-500 text-zinc-950 font-bold uppercase tracking-wider text-[8px] rounded-full shadow-[0_0_12px_rgba(244,63,94,0.6)] border border-rose-400 font-mono z-20 select-none">
        END
      </div>
    );
  }

  const selectedClass = selected ? "ring-2 ring-brand-green/80" : "";
  const isCurrentStep = status === "ready" || status === "running" || status === "awaiting_approval";
  const dimClass = isStepModeActive && !isCurrentStep ? "opacity-30 grayscale-[15%]" : "";

  if (category === "Human Review") {
    return (
      <div className={`relative flex flex-col items-center select-none transition-all duration-200 ${dimClass}`}>
        {/* Handles */}
        <Handle
          type="target"
          position={Position.Left}
          className="bg-sky-500! w-2.5! h-2.5! hover:bg-sky-400! transition-colors"
        />
        <Handle
          type="source"
          position={Position.Right}
          className="bg-sky-500! w-2.5! h-2.5! hover:bg-sky-400! transition-colors"
        />

        {/* Circular Avatar Node */}
        <div
          className={`w-14 h-14 rounded-full bg-zinc-950 border-2 flex items-center justify-center transition-all duration-200 shadow-xl relative ${statusBorderClass} ${statusGlowClass} ${selectedClass}`}
        >
          {/* Internal profile / User icon */}
          <div className="p-2 bg-sky-500/10 rounded-full border border-sky-500/20 text-sky-400 flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>

          {/* Floating mini status badge */}
          {statusBadge && (
            <div className="absolute -top-1.5 -right-1.5 scale-[0.8]">
              {statusBadge}
            </div>
          )}
        </div>

        {/* Label underneath */}
        <div className="mt-2 text-center max-w-[120px] flex flex-col items-center">
          <div className="text-[10px] font-bold text-font-white line-clamp-1 bg-zinc-950/90 border border-zinc-805 px-2 py-0.5 rounded shadow-lg">
            {label || name}
          </div>
          {data.assignedUser && (
            <div className="text-[7.5px] text-sky-400 font-mono font-bold mt-1 bg-sky-950/40 border border-sky-900/30 px-1 py-0.5 rounded uppercase tracking-wider">
              👤 {data.assignedUser.replace("human-", "")}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-52 rounded-xl bg-zinc-950/90 backdrop-blur-md border p-3 flex flex-col space-y-2 text-font-white select-none transition-all duration-200 ${statusBorderClass} ${statusGlowClass} ${selectedClass} ${dimClass}`}
    >
      {roleMarkerBadge}
      {/* Handles */}
      <Handle
        type="target"
        position={Position.Left}
        className="transition-colors"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="transition-colors"
      />

      {/* Node Category header */}
      <div className="flex items-center justify-between border-b border-zinc-900 pb-1.5">
        <div className={`flex items-center space-x-1.5 px-2 py-0.5 rounded text-[9px] font-mono font-medium ${getCategoryColor(category)}`}>
          {getIcon(category)}
          <span>{category}</span>
        </div>
        {statusBadge}
      </div>

      {/* Start / End role badges */}
      {(isStartNode || isEndNode) && (
        <div className="flex items-center gap-1.5 pb-0.5">
          {isStartNode && nodeDefinitionId === "NODE-TRIGGER" && (
            <span className="flex items-center space-x-0.5 text-[8px] bg-emerald-950/65 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-800/30 font-mono uppercase tracking-wider font-semibold">
              <div className="w-1 h-1 bg-emerald-400 rounded-full mr-1 inline-block" />
              Start Node
            </span>
          )}
          {isEndNode && (
            <span className="flex items-center space-x-0.5 text-[8px] bg-rose-950/65 text-rose-400 px-1.5 py-0.5 rounded border border-rose-800/30 font-mono uppercase tracking-wider font-semibold">
              <div className="w-1 h-1 bg-rose-400 rounded-full mr-1 inline-block" />
              End Node
            </span>
          )}
        </div>
      )}

      {/* Node label and metadata */}
      <div>
        <div className="flex items-center justify-between gap-1.5">
          <div className="text-xs font-semibold text-font-white line-clamp-1">{label || name}</div>
          {data.needsHumanApproval && (
            <span 
              className="text-[7.5px] font-bold px-1.5 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-400/20 rounded font-mono uppercase tracking-wider whitespace-nowrap"
              title="Requires human verification downstream"
            >
              Verify
            </span>
          )}
        </div>
        <div className="text-[9px] text-zinc-500 font-mono mt-0.5 uppercase tracking-wide">
          {nodeDefinitionId}
        </div>
      </div>

      {/* Implemented Skills */}
      {data.implementedSkills && data.implementedSkills.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-1.5 border-t border-zinc-900">
          {data.implementedSkills.map((skillId: string) => (
            <span
              key={skillId}
              className="text-[7.5px] px-1 py-0.5 bg-zinc-900/60 border border-zinc-800/40 rounded font-mono text-zinc-400 select-all"
              title={skillId}
            >
              {skillId}
            </span>
          ))}
        </div>
      )}

      {/* Assigned Human Verifier */}
      {data.assignedUser && (
        <div className="flex items-center space-x-1 pt-1.5 border-t border-zinc-900 text-[7.5px] text-zinc-400 font-mono">
          <span className="text-zinc-500">Assignee:</span>
          <span className="text-sky-400 font-bold bg-sky-950/40 px-1 py-0.2 rounded border border-sky-900/35">
            {data.assignedUser.replace("human-", "").toUpperCase()}
          </span>
        </div>
      )}
    </div>
  );
};
