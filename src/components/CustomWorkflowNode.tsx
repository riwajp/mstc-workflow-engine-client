import React from "react";
import { Handle, Position } from "@xyflow/react";
import {
  Activity,
  Brain,
  Shield,
  UserCheck,
  Cpu,
  Zap,
  CheckCircle,
  Flag,
} from "lucide-react";

// ── Design tokens ─────────────────────────────────────────────────────────────
const tok = {
  bgCard: "#1f1f1f",
  bgSunken: "#111111",
  border: "rgba(255,255,255,0.06)",
  borderStrong: "rgba(255,255,255,0.12)",
  text: "#ececec",
  textDim: "#9b9b9b",
  textFaint: "#686868",
  green: "#79BD03",
  greenBright: "#92dd0d",
  greenDim: "rgba(121,189,3,0.14)",
  amber: "#F5A623",
  amberDim: "rgba(245,166,35,0.14)",
  blue: "#56A6FF",
  blueDim: "rgba(86,166,255,0.14)",
  violet: "#B98AFF",
  violetDim: "rgba(185,138,255,0.14)",
  coral: "#FF6F61",
  coralDim: "rgba(255,111,97,0.14)",
  fontMono: "var(--font-mono, ui-monospace, monospace)",
  shadowCard: "0 1px 2px rgba(0,0,0,0.25)",
  rMd: 10,
};

// ── Category helpers ──────────────────────────────────────────────────────────
function getCategoryPalette(
  category: string,
  isStartNode?: boolean
): { dim: string; bright: string } {
  if (isStartNode) return { dim: tok.greenDim, bright: tok.greenBright };
  switch (category) {
    case "Banking":
      return { dim: tok.blueDim, bright: tok.blue };
    case "AI":
      return { dim: tok.violetDim, bright: tok.violet };
    case "Compliance":
    case "Human Review":
      return { dim: tok.amberDim, bright: tok.amber };
    case "General":
    case "NODE-TRIGGER":
      return { dim: tok.greenDim, bright: tok.greenBright };
    default:
      return { dim: tok.blueDim, bright: tok.blue };
  }
}

function getCategoryIcon(category: string, isStartNode?: boolean) {
  if (isStartNode) return Zap;
  switch (category) {
    case "Banking":
      return Activity;
    case "AI":
      return Brain;
    case "Compliance":
      return Shield;
    case "Human Review":
      return UserCheck;
    default:
      return Cpu;
  }
}

// ── Handle shared style ───────────────────────────────────────────────────────
const handleStyle: React.CSSProperties = {
  width: 14,
  height: 14,
  borderRadius: 999,
  background: tok.bgSunken,
  border: `2px solid ${tok.borderStrong}`,
};

// ── Status helpers ────────────────────────────────────────────────────────────
type Status =
  | "pending"
  | "completed"
  | "failed"
  | "running"
  | "awaiting_approval"
  | "ready"
  | "cancelled"
  | string;

function getStatusBorderAndShadow(
  status: Status,
  isStartNode: boolean,
  isEndNode: boolean,
  nodeDefinitionId: string,
  catBright: string,
  catDim: string
): { borderColor: string; boxShadow: string; animation?: string } {
  switch (status) {
    case "completed":
      return {
        borderColor: tok.green,
        boxShadow: `0 0 0 0px transparent, 0 0 10px rgba(121,189,3,0.2), ${tok.shadowCard}`,
      };
    case "failed":
      return {
        borderColor: tok.coral,
        boxShadow: tok.shadowCard,
      };
    case "running":
      return {
        borderColor: tok.blue,
        boxShadow: tok.shadowCard,
        animation: "pulse 1.5s ease-in-out infinite",
      };
    case "awaiting_approval":
      return {
        borderColor: tok.amber,
        boxShadow: `0 0 12px rgba(245,166,35,0.3), ${tok.shadowCard}`,
      };
    case "ready":
      return {
        borderColor: tok.amber,
        boxShadow: `0 0 0 2px rgba(245,166,35,0.35), ${tok.shadowCard}`,
      };
    default:
      // design mode
      if (isStartNode && nodeDefinitionId === "NODE-TRIGGER") {
        return { borderColor: tok.greenBright, boxShadow: `0 0 12px rgba(121,189,3,0.25), ${tok.shadowCard}` };
      }
      if (isEndNode) {
        return { borderColor: tok.coral, boxShadow: `0 0 12px rgba(255,111,97,0.2), ${tok.shadowCard}` };
      }
      return { borderColor: tok.borderStrong, boxShadow: tok.shadowCard };
  }
}

// ── Status indicator row ──────────────────────────────────────────────────────
const StatusIndicator: React.FC<{ status: Status }> = ({ status }) => {
  if (!status || status === "pending" || status === "cancelled") return null;

  const mono: React.CSSProperties = {
    fontFamily: tok.fontMono,
    fontSize: 10,
  };

  if (status === "running") {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 3 }}>
        <div
          style={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            background: tok.blue,
            opacity: 0.9,
            animation: "ping 1s cubic-bezier(0,0,0.2,1) infinite",
          }}
        />
        <span style={{ ...mono, color: tok.blue }}>Running</span>
      </div>
    );
  }
  if (status === "awaiting_approval") {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 3 }}>
        <div
          style={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            background: tok.amber,
            animation: "pulse 1.5s ease-in-out infinite",
          }}
        />
        <span style={{ ...mono, color: tok.amber }}>Awaiting</span>
      </div>
    );
  }
  if (status === "completed") {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 3 }}>
        <CheckCircle size={11} style={{ color: tok.green }} />
        <span style={{ ...mono, color: tok.green }}>Done</span>
      </div>
    );
  }
  return null;
};

// ── Main component ────────────────────────────────────────────────────────────
export const CustomWorkflowNode: React.FC<any> = ({ data, selected }) => {
  const {
    label,
    name,
    nodeDefinitionId,
    status = "pending",
    category,
    isStartNode,
    isEndNode,
    isStepModeActive,
  } = data;

  const palette = getCategoryPalette(category, isStartNode && nodeDefinitionId === "NODE-TRIGGER");
  const IconComp = getCategoryIcon(category, isStartNode && nodeDefinitionId === "NODE-TRIGGER");

  const { borderColor, boxShadow, animation } = getStatusBorderAndShadow(
    status,
    !!isStartNode,
    !!isEndNode,
    nodeDefinitionId,
    palette.bright,
    palette.dim
  );

  const isCurrentStep =
    status === "ready" || status === "running" || status === "awaiting_approval";
  const dimmed = isStepModeActive && !isCurrentStep;

  const cardStyle: React.CSSProperties = {
    position: "relative",
    width: 232,
    height: 72,
    background: tok.bgCard,
    border: `1px solid ${selected ? palette.bright : borderColor}`,
    borderRadius: tok.rMd,
    boxShadow: selected
      ? `0 0 0 2px ${palette.dim}, ${tok.shadowCard}`
      : boxShadow,
    cursor: "grab",
    userSelect: "none",
    transition: "box-shadow 0.12s, border-color 0.12s",
    opacity: dimmed ? 0.3 : 1,
    animation,
    overflow: "visible",
  };

  return (
    <div style={cardStyle}>
      {/* Accent bar */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 10,
          bottom: 10,
          width: 3,
          borderRadius: 3,
          background: palette.bright,
        }}
      />

      {/* ReactFlow Handles */}
      <Handle
        type="target"
        position={Position.Left}
        style={{ ...handleStyle, left: -7 }}
      />
      <Handle
        type="source"
        position={Position.Right}
        style={{ ...handleStyle, right: -7 }}
      />

      {/* START badge */}
      {isStartNode && nodeDefinitionId === "NODE-TRIGGER" && (
        <div
          style={{
            position: "absolute",
            top: -10,
            left: 12,
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            fontSize: 10,
            fontWeight: 700,
            padding: "2px 6px",
            borderRadius: 999,
            background: tok.greenDim,
            color: tok.greenBright,
            border: `1px solid ${tok.green}`,
            fontFamily: tok.fontMono,
            zIndex: 10,
          }}
        >
          <Zap size={9} />
          START
        </div>
      )}

      {/* EXIT badge */}
      {isEndNode && (
        <div
          style={{
            position: "absolute",
            top: -10,
            left: 12,
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            fontSize: 10,
            fontWeight: 700,
            padding: "2px 6px",
            borderRadius: 999,
            background: tok.coralDim,
            color: tok.coral,
            border: `1px solid ${tok.coral}`,
            fontFamily: tok.fontMono,
            zIndex: 10,
          }}
        >
          <Flag size={9} />
          EXIT
        </div>
      )}

      {/* AND / join badge */}
      {data.join && (
        <div
          style={{
            position: "absolute",
            top: -10,
            right: 12,
            display: "inline-flex",
            alignItems: "center",
            fontSize: 9.5,
            fontWeight: 700,
            padding: "2px 6px",
            borderRadius: 999,
            background: tok.violetDim,
            color: tok.violet,
            fontFamily: tok.fontMono,
            zIndex: 10,
          }}
        >
          AND
        </div>
      )}

      {/* Content row */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 11,
          padding: "0 14px",
          height: "100%",
        }}
      >
        {/* NodeChip */}
        <div
          style={{
            width: 34,
            height: 34,
            minWidth: 34,
            borderRadius: 7,
            background: palette.dim,
            color: palette.bright,
            display: "grid",
            placeItems: "center",
          }}
        >
          <IconComp size={18} />
        </div>

        {/* Text */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 13.5,
              fontWeight: 600,
              color: tok.text,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {label || name}
          </div>
          <div
            style={{
              fontSize: 10.5,
              fontFamily: tok.fontMono,
              color: tok.textFaint,
              marginTop: 2,
            }}
          >
            {category || nodeDefinitionId}
          </div>
          <StatusIndicator status={status} />
        </div>
      </div>
    </div>
  );
};
