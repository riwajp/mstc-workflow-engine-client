import React, { useState, useEffect, useCallback } from "react";
import {
  ReactFlow,
  Background,
  useNodesState,
  useEdgesState,
} from "@xyflow/react";
import type { Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Play,
  RotateCw,
  CheckCircle,
  XCircle,
  Clock,
  UserCheck,
  ShieldAlert,
  Database,
  Terminal,
  Lock,
  SkipForward,
  X,
} from "lucide-react";
import api from "../api.js";
import { CustomWorkflowNode } from "./CustomWorkflowNode.tsx";

const nodeTypes = { custom: CustomWorkflowNode };

interface SimulationPanelProps {
  workflowId: string;
  workflowVersion: string;
  activeExecutionId: string | null;
  setActiveExecutionId: (id: string | null) => void;
  executions: any[];
  refreshExecutions: () => void;
  nodeDefinitions: any[];
  currentWorkflow?: any;
  humans: any[];
  skills: any[];
  nodes: Node<any>[];
  edges: any[];
}

/* ─── helpers ─── */
function fieldLabel(text: string) {
  return (
    <span style={{
      display: "block", fontSize: 11, fontWeight: 700, letterSpacing: "0.04em",
      textTransform: "uppercase", color: "var(--text-faint)", marginBottom: 7,
    }}>
      {text}
    </span>
  );
}

const EVENT_TONE: Record<string, string> = {
  "node.started": "var(--blue)",
  "node.completed": "var(--green)",
  "node.failed": "var(--coral)",
  "workflow.started": "var(--green-bright)",
  "workflow.completed": "var(--green-bright)",
  "approval.requested": "var(--amber)",
  "approval.granted": "var(--green-bright)",
  "state.updated": "var(--violet)",
};

/* ─── sub-components ─── */

function Badge({ children, tone }: { children: React.ReactNode; tone: "green" | "amber" | "blue" | "coral" | "gray" }) {
  const colors: Record<string, { bg: string; color: string }> = {
    green: { bg: "var(--green-dim)", color: "var(--green-bright)" },
    amber: { bg: "var(--amber-dim)", color: "var(--amber)" },
    blue:  { bg: "var(--blue-dim)",  color: "var(--blue)" },
    coral: { bg: "var(--coral-dim)", color: "var(--coral)" },
    gray:  { bg: "rgba(255,255,255,0.06)", color: "var(--text-dim)" },
  };
  const c = colors[tone];
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "2px 8px", borderRadius: 999,
      fontSize: 10.5, fontWeight: 500, fontFamily: "var(--font-mono)",
      background: c.bg, color: c.color,
    }}>
      {children}
    </span>
  );
}

function StepPanel({ blocked, onStep, activeExec }: { blocked: boolean; onStep: () => void; activeExec: any }) {
  const isStepMode = activeExec?.isStepMode;
  const status = activeExec?.status;
  const canStep = isStepMode && status === "paused" && !blocked;

  if (!activeExec || !isStepMode) return null;

  return (
    <div style={{
      background: "var(--bg-card)", border: "1px solid var(--border)",
      borderRadius: "var(--r-lg)", overflow: "hidden",
    }}>
      <div style={{
        padding: "12px 14px", borderBottom: "1px solid var(--border)",
        display: "flex", alignItems: "center", gap: 8,
      }}>
        <SkipForward style={{ width: 15, height: 15, color: "var(--text-dim)" }} />
        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>Manual Stepping</span>
        <span style={{
          marginLeft: "auto", fontSize: 10.5, fontFamily: "var(--font-mono)",
          background: "var(--blue-dim)", color: "var(--blue)",
          padding: "2px 8px", borderRadius: 999,
        }}>step mode</span>
      </div>
      <div style={{ padding: 14 }}>
        {fieldLabel("Status")}
        <div style={{ fontSize: 12.5, color: status === "paused" ? "var(--amber)" : "var(--text-dim)", marginBottom: 12 }}>
          {status === "paused" ? "Paused — ready to step" : status === "running" ? "Executing…" : status}
        </div>
        <button
          onClick={onStep}
          disabled={!canStep}
          style={{
            width: "100%", display: "flex", alignItems: "center", justifyContent: "center",
            gap: 8, padding: "9px 0", borderRadius: "var(--r-md)",
            background: canStep ? "var(--green)" : "var(--bg-input)",
            border: "1px solid var(--border)",
            color: canStep ? "#11210a" : "var(--text-faint)",
            fontWeight: canStep ? 600 : 400, fontSize: 13,
            cursor: canStep ? "pointer" : "not-allowed", transition: "all 0.15s",
          }}
        >
          <Play style={{ width: 14, height: 14 }} />
          Execute Next Step
        </button>
        {blocked && (
          <p style={{
            fontSize: 11.5, color: "var(--amber)", margin: "9px 0 0",
            display: "flex", gap: 6, alignItems: "flex-start", lineHeight: 1.4,
          }}>
            <UserCheck style={{ width: 13, height: 13, flexShrink: 0, marginTop: 1 }} />
            Blocked on human approval — resolve in the Review Board below.
          </p>
        )}
      </div>
    </div>
  );
}

function ReviewBoard({
  node, requiredSkills, actorId, setActorId, humans, overrideDecision, setOverrideDecision,
  approvedLimit, setApprovedLimit, reviewComment, setReviewComment,
  onApprove, onReject,
}: any) {
  return (
    <div style={{
      border: "1px solid rgba(245,166,35,0.32)", borderRadius: "var(--r-lg)",
      background: "var(--bg-card)", overflow: "hidden",
    }}>
      <div style={{
        padding: "13px 15px", display: "flex", alignItems: "center", gap: 10,
        background: "var(--amber-dim)", borderBottom: "1px solid rgba(245,166,35,0.2)",
      }}>
        <div style={{
          width: 30, height: 30, borderRadius: 7, background: "var(--amber-dim)",
          color: "var(--amber)", display: "grid", placeItems: "center", flexShrink: 0,
        }}>
          <UserCheck style={{ width: 16, height: 16 }} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>Analyst Review Board</div>
          <div style={{ fontSize: 10.5, fontFamily: "var(--font-mono)", color: "var(--amber)" }}>
            {node.name} · awaiting_approval
          </div>
        </div>
      </div>

      <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 13 }}>
        {requiredSkills.length > 0 && (
          <div>
            {fieldLabel("Required Skills")}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {requiredSkills.map((hs: string) => (
                <Badge key={hs} tone="amber">{hs}</Badge>
              ))}
            </div>
          </div>
        )}

        <div>
          {fieldLabel("Acting Verifier")}
          <select
            value={actorId}
            onChange={(e) => setActorId(e.target.value)}
            style={{
              width: "100%", background: "var(--bg-input)", border: "1px solid var(--border)",
              borderRadius: "var(--r-sm)", padding: "9px 11px", fontSize: 12,
              color: "var(--text)", fontFamily: "var(--font-mono)", outline: "none",
            }}
          >
            <option value="">— Select Verifier —</option>
            {humans.map((h: any) => {
              const qualified = requiredSkills.every((req: string) => h.skills?.includes(req));
              return (
                <option key={h.id} value={h.id}>
                  {h.name} ({h.level || "L1"}) {qualified ? "✓" : "⚠"}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          {fieldLabel("Decision Override")}
          <select
            value={overrideDecision}
            onChange={(e) => setOverrideDecision(e.target.value)}
            style={{
              width: "100%", background: "var(--bg-input)", border: "1px solid var(--border)",
              borderRadius: "var(--r-sm)", padding: "9px 11px", fontSize: 12,
              color: "var(--text)", outline: "none",
            }}
          >
            <option>Approve within limit</option>
            <option>Approve full amount</option>
            <option>Counter-offer</option>
            <option>Decline</option>
          </select>
        </div>

        <div>
          {fieldLabel("Approved Limit")}
          <div style={{
            display: "flex", alignItems: "center",
            background: "var(--bg-input)", border: "1px solid var(--border)", borderRadius: "var(--r-sm)",
          }}>
            <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-faint)", padding: "0 0 0 11px" }}>$</span>
            <input
              value={approvedLimit}
              onChange={(e) => setApprovedLimit(e.target.value)}
              style={{
                flex: 1, background: "transparent", border: "none", outline: "none",
                color: "var(--text)", fontSize: 13, padding: "9px 11px 9px 4px",
                fontFamily: "var(--font-mono)",
              }}
            />
          </div>
        </div>

        <div>
          {fieldLabel("Review Comments")}
          <textarea
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="Optional notes for the audit log…"
            style={{
              width: "100%", background: "var(--bg-input)", border: "1px solid var(--border)",
              borderRadius: "var(--r-sm)", padding: "9px 11px", fontSize: 12,
              color: "var(--text)", outline: "none", resize: "vertical", minHeight: 54,
              lineHeight: 1.5, fontFamily: "var(--font-sans)",
            }}
          />
        </div>

        <div style={{ display: "flex", gap: 9 }}>
          <button
            onClick={onReject}
            style={{
              flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
              padding: "9px 0", borderRadius: "var(--r-md)", cursor: "pointer",
              background: "var(--coral-dim)", border: "1px solid var(--coral)",
              color: "var(--coral)", fontSize: 13, fontWeight: 500,
            }}
          >
            <X style={{ width: 15, height: 15 }} />
            Reject
          </button>
          <button
            onClick={onApprove}
            style={{
              flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
              padding: "9px 0", borderRadius: "var(--r-md)", cursor: "pointer",
              background: "var(--green)", border: "none",
              color: "#11210a", fontSize: 13, fontWeight: 600,
            }}
          >
            <CheckCircle style={{ width: 15, height: 15 }} />
            Approve
          </button>
        </div>
      </div>
    </div>
  );
}

function StateStore({ state, initialStateKeys }: { state: Record<string, any>; initialStateKeys: string[] }) {
  const inputKeys = Object.keys(state).filter(k => initialStateKeys.includes(k));
  const outputKeys = Object.keys(state).filter(k => !initialStateKeys.includes(k));

  const row = (k: string, v: any, tone: string) => (
    <div key={k} style={{
      display: "flex", justifyContent: "space-between", gap: 12,
      padding: "6px 0", borderBottom: "1px solid var(--border-faint)",
    }}>
      <span style={{
        fontFamily: "var(--font-mono)", fontSize: 11.5, color: "var(--text-dim)",
        whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flex: 1, minWidth: 0,
      }}>{k}</span>
      <span style={{
        fontFamily: "var(--font-mono)", fontSize: 11.5, color: tone,
        whiteSpace: "nowrap", flexShrink: 0,
      }}>
        {typeof v === "object" ? JSON.stringify(v) : String(v)}
      </span>
    </div>
  );

  return (
    <div>
      {/* Input data */}
      <div style={{ padding: "8px 16px 10px" }}>
        <div style={{
          fontSize: 10, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase",
          color: "var(--text-faint)", marginBottom: 6, display: "flex", alignItems: "center", gap: 6,
        }}>
          <span style={{ width: 6, height: 6, borderRadius: 999, background: "var(--green)", display: "inline-block" }} />
          Initial Input Data
        </div>
        {inputKeys.length === 0
          ? <span style={{ fontSize: 11, color: "var(--text-faint)", fontFamily: "var(--font-mono)" }}>—</span>
          : inputKeys.map(k => row(k, state[k], "var(--green-bright)"))
        }
      </div>
      <div style={{ height: 1, background: "var(--border)" }} />
      {/* Output data */}
      <div style={{ padding: "8px 16px 10px" }}>
        <div style={{
          fontSize: 10, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase",
          color: "var(--text-faint)", marginBottom: 6, display: "flex", alignItems: "center", gap: 6,
        }}>
          <span style={{ width: 6, height: 6, borderRadius: 999, background: "var(--blue)", display: "inline-block" }} />
          Engine Outputs
        </div>
        {outputKeys.length === 0
          ? <span style={{ fontSize: 11, color: "var(--text-faint)", fontFamily: "var(--font-mono)" }}>No outputs yet</span>
          : outputKeys.map(k => row(k, state[k], "var(--blue)"))
        }
      </div>
    </div>
  );
}

function AuditTrail({ logs }: { logs: any[] }) {
  if (logs.length === 0) {
    return (
      <div style={{ padding: "24px 18px", textAlign: "center", color: "var(--text-faint)", fontSize: 12 }}>
        No audit events yet.
      </div>
    );
  }

  return (
    <div style={{ padding: "8px 0", overflowY: "auto" }}>
      {logs.map((log, i) => {
        const tone = EVENT_TONE[log.action] || "var(--text-faint)";
        return (
          <div key={log.id || i} style={{ display: "flex", gap: 11, padding: "9px 18px" }}>
            <span style={{
              width: 7, height: 7, borderRadius: 999, marginTop: 5, flexShrink: 0, background: tone,
            }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 11.5, color: tone }}>
                  {log.action}
                </span>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-faint)",
                  marginLeft: "auto", flexShrink: 0,
                }}>
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <div style={{ fontSize: 12, color: "var(--text-dim)", marginTop: 3, lineHeight: 1.45 }}>
                {log.metadata?.nodeId && (
                  <span style={{ color: "var(--text)" }}>{log.metadata.nodeId} · </span>
                )}
                {log.metadata?.error && (
                  <span style={{ color: "var(--coral)" }}>{log.metadata.error}</span>
                )}
                {!log.metadata?.error && (
                  <span>{log.actorId || "engine"}</span>
                )}
                {log.metadata && <Lock style={{ width: 10, height: 10, color: "var(--text-faint)", display: "inline", marginLeft: 5, verticalAlign: "middle" }} />}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function StartRunModal({ onClose, onStart, humans, initialStateStr, setInitialStateStr, actorId, setActorId, isStepMode, setIsStepMode }: any) {
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 200,
      background: "rgba(0,0,0,0.6)", backdropFilter: "blur(3px)",
      display: "flex", alignItems: "center", justifyContent: "center",
      animation: "fade 0.15s ease",
    }}>
      <div style={{
        width: 520, maxWidth: "calc(100vw - 40px)",
        background: "var(--bg-elev)", border: "1px solid var(--border-strong)",
        borderRadius: "var(--r-xl)", boxShadow: "var(--shadow-pop)",
        animation: "pop 0.18s cubic-bezier(.2,.8,.3,1.1)",
      }}>
        <div style={{
          padding: "18px 22px", borderBottom: "1px solid var(--border)",
          display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          <h2 style={{ fontFamily: "var(--font-heading)", fontSize: 17, fontWeight: 600, margin: 0, color: "var(--text)" }}>
            Start Simulation Run
          </h2>
          <button onClick={onClose} style={{
            width: 32, height: 32, display: "grid", placeItems: "center",
            background: "var(--bg-card-hover)", border: "1px solid var(--border)",
            borderRadius: "var(--r-sm)", cursor: "pointer", color: "var(--text-dim)",
          }}>
            <X style={{ width: 16, height: 16 }} />
          </button>
        </div>

        <div style={{ padding: 22, display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            {fieldLabel("Initiating Actor")}
            <select
              value={actorId}
              onChange={(e) => setActorId(e.target.value)}
              style={{
                width: "100%", background: "var(--bg-input)", border: "1px solid var(--border)",
                borderRadius: "var(--r-sm)", padding: "9px 11px", fontSize: 13,
                color: "var(--text)", fontFamily: "var(--font-mono)", outline: "none",
              }}
            >
              {humans.map((h: any) => (
                <option key={h.id} value={h.id}>{h.name} ({h.level || "L1"}) — {h.id}</option>
              ))}
            </select>
          </div>

          <div>
            {fieldLabel("Initial State Data (JSON)")}
            <textarea
              value={initialStateStr}
              onChange={(e) => setInitialStateStr(e.target.value)}
              rows={6}
              style={{
                width: "100%", background: "var(--bg-input)", border: "1px solid var(--border)",
                borderRadius: "var(--r-sm)", padding: "9px 11px", fontSize: 12,
                color: "var(--text)", fontFamily: "var(--font-mono)", outline: "none",
                resize: "vertical", lineHeight: 1.5,
              }}
            />
          </div>

          <label style={{
            display: "flex", gap: 10, alignItems: "center", cursor: "pointer",
            padding: "10px 12px", background: "var(--bg-sunken)",
            borderRadius: "var(--r-sm)", border: "1px solid var(--border)",
          }}>
            <input
              type="checkbox"
              checked={isStepMode}
              onChange={(e) => setIsStepMode(e.target.checked)}
              style={{ width: 16, height: 16, accentColor: "var(--green)" }}
            />
            <div>
              <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text)" }}>Step-by-Step execution mode</div>
              <div style={{ fontSize: 11.5, color: "var(--text-faint)" }}>Pause before each node to inspect state manually.</div>
            </div>
          </label>
        </div>

        <div style={{
          padding: "14px 22px", borderTop: "1px solid var(--border)",
          display: "flex", justifyContent: "flex-end", gap: 10,
        }}>
          <button onClick={onClose} style={{
            padding: "7px 14px", borderRadius: "var(--r-md)", background: "none",
            border: "none", color: "var(--text-dim)", fontSize: 13, cursor: "pointer",
          }}>
            Cancel
          </button>
          <button
            onClick={onStart}
            style={{
              display: "inline-flex", alignItems: "center", gap: 7,
              padding: "7px 16px", borderRadius: "var(--r-md)",
              background: "var(--green)", border: "none",
              color: "#11210a", fontSize: 13, fontWeight: 600, cursor: "pointer",
            }}
          >
            <Play style={{ width: 14, height: 14 }} />
            Start Run
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── main component ─── */
export const SimulationPanel: React.FC<SimulationPanelProps> = ({
  workflowId,
  workflowVersion,
  activeExecutionId,
  setActiveExecutionId,
  executions,
  refreshExecutions,
  nodeDefinitions,
  currentWorkflow,
  humans = [],
  skills = [],
  nodes: designNodes,
  edges: designEdges,
}) => {
  const [showStartModal, setShowStartModal] = useState(false);
  const [initialStateStr, setInitialStateStr] = useState("{\n  \n}");
  const [actorId, setActorId] = useState("");
  const [activeExec, setActiveExec] = useState<any | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [isStepMode, setIsStepMode] = useState(false);
  const [reviewComment, setReviewComment] = useState("");
  const [overrideDecision, setOverrideDecision] = useState("Approve within limit");
  const [approvedLimit, setApprovedLimit] = useState("10000");

  // Live graph nodes (colored by status)
  const [liveNodes, setLiveNodes, onLiveNodesChange] = useNodesState<any>([]);
  const [liveEdges, setLiveEdges, onLiveEdgesChange] = useEdgesState<any>([]);

  useEffect(() => {
    if (humans.length > 0 && !actorId) {
      setActorId(humans[0].id);
    }
  }, [humans, actorId]);

  // Sync design nodes/edges into live graph
  useEffect(() => {
    setLiveNodes(designNodes.map(n => ({ ...n, data: { ...n.data, status: "pending" } })));
    setLiveEdges(designEdges.map(e => ({ ...e, animated: false })));
  }, [designNodes, designEdges]);

  // Update live node statuses from active execution
  useEffect(() => {
    if (!activeExec?.nodeStatuses) return;
    setLiveNodes(prev =>
      prev.map(n => ({
        ...n,
        data: { ...n.data, status: activeExec.nodeStatuses[n.id] || "pending" },
      }))
    );
    setLiveEdges(prev =>
      prev.map(e => ({
        ...e,
        animated: activeExec.nodeStatuses[e.source] === "completed",
        style: activeExec.nodeStatuses[e.source] === "completed"
          ? { stroke: "rgba(121,189,3,0.6)", strokeWidth: 2 }
          : { stroke: "rgba(255,255,255,0.12)", strokeWidth: 1.8 },
      }))
    );
  }, [activeExec?.nodeStatuses]);

  // Polling for active execution
  useEffect(() => {
    if (!activeExecutionId) { setActiveExec(null); setAuditLogs([]); return; }
    const fetch = () => {
      api.getExecution(activeExecutionId).then(setActiveExec).catch(console.error);
      api.getAuditLogs(activeExecutionId).then(d => setAuditLogs([...d].reverse())).catch(console.error);
    };
    fetch();
    const iv = setInterval(() => {
      if (activeExec?.status === "running" || activeExec?.status === "paused") {
        fetch(); refreshExecutions();
      }
    }, 1500);
    return () => clearInterval(iv);
  }, [activeExecutionId, activeExec?.status]);

  // Awaiting approval nodes
  const awaitingApprovalNodes = activeExec
    ? Object.entries(activeExec.nodeStatuses || {})
        .filter(([, st]) => st === "awaiting_approval")
        .map(([nodeId]) => {
          const def = nodeDefinitions.find(n => n.id === nodeId.split("-")[0]);
          return { id: nodeId, name: def?.name || nodeId };
        })
    : [];

  const currentNodeId = awaitingApprovalNodes[0]?.id;
  const currentNodeInWorkflow = currentWorkflow?.nodes?.find((n: any) => n.id === currentNodeId);

  const getRequiredSkills = useCallback(() => {
    if (!currentNodeId || !currentWorkflow) return [];
    const inEdges = currentWorkflow.edges?.filter((e: any) => e.targetNodeId === currentNodeId) || [];
    const preds = inEdges.map((e: any) => currentWorkflow.nodes?.find((n: any) => n.id === e.sourceNodeId)).filter(Boolean);
    const set = new Set<string>();
    const selfSkills = currentNodeInWorkflow?.implementedSkills || [];
    for (const sid of selfSkills) {
      const sk = skills.find((s: any) => s.agent_skill_id === sid);
      sk?.verificationRequirement?.requiredSkills?.forEach((hs: string) => set.add(hs));
    }
    for (const pred of preds) {
      for (const sid of (pred.implementedSkills || [])) {
        const sk = skills.find((s: any) => s.agent_skill_id === sid);
        sk?.verificationRequirement?.requiredSkills?.forEach((hs: string) => set.add(hs));
      }
    }
    return Array.from(set);
  }, [currentNodeId, currentWorkflow, currentNodeInWorkflow, skills]);

  const requiredSkills = getRequiredSkills();

  const handleStartSimulation = async () => {
    try {
      const parsedState = JSON.parse(initialStateStr);
      const exec = await api.executeWorkflow(workflowId, workflowVersion, parsedState, actorId, isStepMode, currentWorkflow);
      setActiveExecutionId(exec.id);
      setShowStartModal(false);
      refreshExecutions();
    } catch (err: any) {
      if (err instanceof SyntaxError) { alert("Invalid initial state JSON"); return; }
      alert(`Failed to start simulation: ${err?.response?.data?.error || err.message}`);
    }
  };

  const handleStepExecution = async () => {
    if (!activeExecutionId) return;
    try {
      await api.stepExecution(activeExecutionId, actorId);
      const [details, logs] = await Promise.all([
        api.getExecution(activeExecutionId),
        api.getAuditLogs(activeExecutionId),
      ]);
      setActiveExec(details);
      setAuditLogs([...logs].reverse());
      refreshExecutions();
    } catch (err: any) {
      alert(`Step failed: ${err?.response?.data?.error || err.message}`);
    }
  };

  const handleApprove = async () => {
    if (!activeExecutionId || !currentNodeId) return;
    try {
      await api.approveNode(activeExecutionId, currentNodeId, actorId, {
        reviewerComment: reviewComment,
        overrideDecision,
        approvedLimit: parseFloat(approvedLimit) || 0,
        reviewedAt: new Date().toISOString(),
        reviewedBy: actorId,
      });
      setReviewComment("");
      const [details, logs] = await Promise.all([
        api.getExecution(activeExecutionId),
        api.getAuditLogs(activeExecutionId),
      ]);
      setActiveExec(details);
      setAuditLogs([...logs].reverse());
      refreshExecutions();
    } catch (err: any) {
      alert(`Approval failed: ${err?.response?.data?.error || err.message}`);
    }
  };

  const handleReject = async () => {
    if (!activeExecutionId || !currentNodeId) return;
    const reason = prompt("Rejection reason:") || "Rejected";
    try {
      await api.rejectNode(activeExecutionId, currentNodeId, actorId, reason);
      const [details, logs] = await Promise.all([
        api.getExecution(activeExecutionId),
        api.getAuditLogs(activeExecutionId),
      ]);
      setActiveExec(details);
      setAuditLogs([...logs].reverse());
      refreshExecutions();
    } catch (err: any) {
      alert(`Rejection failed: ${err?.response?.data?.error || err.message}`);
    }
  };

  // Progress
  const doneCount = activeExec
    ? Object.values(activeExec.nodeStatuses || {}).filter(s => s === "completed").length
    : 0;
  const totalCount = liveNodes.length || 1;
  const pct = Math.round((doneCount / totalCount) * 100);

  // Status badge for exec
  const execStatus = activeExec?.status || "pending";
  const statusTone = execStatus === "completed" ? "green" : execStatus === "failed" ? "coral" : execStatus === "running" ? "blue" : execStatus === "paused" ? "amber" : "gray";

  const activeRun = executions.find(e => e.id === activeExecutionId);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>

      {/* Sub-toolbar */}
      <div style={{
        height: 52, flexShrink: 0, borderBottom: "1px solid var(--border)",
        background: "var(--bg-elev)", display: "flex", alignItems: "center",
        gap: 14, padding: "0 16px",
      }}>
        <Play style={{ width: 15, height: 15, color: "var(--text-dim)" }} />
        <span style={{ fontSize: 12.5, color: "var(--text-dim)" }}>Active run</span>

        <select
          value={activeExecutionId || ""}
          onChange={(e) => setActiveExecutionId(e.target.value || null)}
          style={{
            minWidth: 280, background: "var(--bg-input)", border: "1px solid var(--border)",
            borderRadius: "var(--r-sm)", padding: "7px 11px", fontSize: 12.5,
            color: "var(--text)", outline: "none", fontWeight: 500,
          }}
        >
          <option value="">— No Run Selected —</option>
          {executions
            .filter(ex => ex.workflowId === workflowId || ex.workflowId === `${workflowId}-deployed`)
            .map(ex => {
              const isProd = ex.workflowId?.endsWith("-deployed") || ex.initiatedBy === "trigger-api";
              return (
                <option key={ex.id} value={ex.id}>
                  {isProd ? "⚡" : "🛠"} {ex.id.substring(0, 8)} — {ex.status} · {new Date(ex.startedAt || ex.createdAt || Date.now()).toLocaleTimeString()}
                </option>
              );
            })}
        </select>

        {activeExec && <Badge tone={statusTone as any}>{execStatus}</Badge>}
        {activeRun && (
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11.5, color: "var(--text-faint)" }}>
            actor: {activeExec?.initiatedBy || actorId || "—"}
          </span>
        )}

        <button
          onClick={() => setShowStartModal(true)}
          style={{
            marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 7,
            padding: "7px 14px", borderRadius: "var(--r-md)", background: "var(--green)",
            border: "none", color: "#11210a", fontSize: 13, fontWeight: 600, cursor: "pointer",
          }}
        >
          <Play style={{ width: 14, height: 14 }} />
          Start Run
        </button>
      </div>

      {/* 3-column body */}
      <div style={{ flex: 1, display: "flex", minHeight: 0 }}>

        {/* Left column — step controls + review board */}
        <aside style={{
          width: 320, flexShrink: 0, borderRight: "1px solid var(--border)",
          background: "var(--bg)", padding: 16, display: "flex",
          flexDirection: "column", gap: 16, overflowY: "auto",
        }}>
          {activeExec ? (
            <>
              <StepPanel blocked={awaitingApprovalNodes.length > 0} onStep={handleStepExecution} activeExec={activeExec} />
              {awaitingApprovalNodes.map(node => (
                <ReviewBoard
                  key={node.id}
                  node={node}
                  requiredSkills={requiredSkills}
                  actorId={actorId}
                  setActorId={setActorId}
                  humans={humans}
                  overrideDecision={overrideDecision}
                  setOverrideDecision={setOverrideDecision}
                  approvedLimit={approvedLimit}
                  setApprovedLimit={setApprovedLimit}
                  reviewComment={reviewComment}
                  setReviewComment={setReviewComment}
                  onApprove={handleApprove}
                  onReject={handleReject}
                />
              ))}
              {awaitingApprovalNodes.length === 0 && execStatus === "completed" && (
                <div style={{
                  background: "var(--bg-card)", border: "1px solid var(--border)",
                  borderRadius: "var(--r-lg)", padding: 16, textAlign: "center",
                }}>
                  <CheckCircle style={{ width: 22, height: 22, color: "var(--green)", margin: "0 auto 6px" }} />
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>Run complete</div>
                  <div style={{ fontSize: 12, color: "var(--text-dim)", marginTop: 4 }}>
                    See the audit trail on the right.
                  </div>
                </div>
              )}
              {execStatus === "running" && (
                <div style={{
                  display: "flex", alignItems: "center", gap: 8, fontSize: 12,
                  color: "var(--blue)", padding: "8px 0",
                }}>
                  <RotateCw style={{ width: 14, height: 14, animation: "spin 1s linear infinite" }} />
                  Executing in background…
                </div>
              )}
            </>
          ) : (
            <div style={{
              flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
              justifyContent: "center", textAlign: "center", color: "var(--text-faint)",
            }}>
              <Play style={{ width: 32, height: 32, opacity: 0.3, marginBottom: 10 }} />
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-dim)", marginBottom: 6 }}>
                No active simulation
              </div>
              <div style={{ fontSize: 12, maxWidth: 200, lineHeight: 1.5 }}>
                Select a run from the toolbar or click Start Run.
              </div>
            </div>
          )}
        </aside>

        {/* Center — run progress + live graph */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          {/* Progress bar row */}
          <div style={{
            height: 52, flexShrink: 0, borderBottom: "1px solid var(--border)",
            display: "flex", alignItems: "center", gap: 14, padding: "0 20px",
          }}>
            <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text)" }}>Run Progress</span>
            <div style={{
              flex: 1, maxWidth: 280, height: 6, borderRadius: 999,
              background: "var(--bg-card)", overflow: "hidden",
            }}>
              <div style={{
                width: `${pct}%`, height: "100%", background: "var(--green)",
                borderRadius: 999, transition: "width 0.4s",
              }} />
            </div>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-dim)" }}>
              {doneCount} / {totalCount} complete
            </span>
            {awaitingApprovalNodes.length > 0 && (
              <span style={{
                marginLeft: "auto", fontSize: 12.5, color: "var(--amber)",
                display: "flex", alignItems: "center", gap: 7,
              }}>
                <span className="pulse-dot" style={{ background: "var(--amber)", boxShadow: "0 0 0 0 rgba(245,166,35,0.5)" }} />
                Paused at {awaitingApprovalNodes[0].name}
              </span>
            )}
            {execStatus === "completed" && (
              <span style={{ marginLeft: "auto", fontSize: 12.5, color: "var(--green-bright)", display: "flex", alignItems: "center", gap: 6 }}>
                <CheckCircle style={{ width: 14, height: 14 }} />
                Run complete
              </span>
            )}
          </div>

          {/* ReactFlow live graph */}
          <div style={{ flex: 1, position: "relative", backgroundColor: "var(--bg-sunken)" }}>
            <ReactFlow
              nodes={liveNodes}
              edges={liveEdges}
              nodeTypes={nodeTypes}
              onNodesChange={onLiveNodesChange}
              onEdgesChange={onLiveEdgesChange}
              nodesDraggable={false}
              nodesConnectable={false}
              elementsSelectable={false}
              panOnDrag={true}
              zoomOnScroll={true}
              fitView
            >
              <Background color="rgba(255,255,255,0.04)" gap={22} size={1} />
            </ReactFlow>

            {/* Legend */}
            <div style={{
              position: "absolute", left: 16, bottom: 14,
              display: "flex", gap: 14, padding: "6px 12px",
              background: "rgba(17,17,17,0.75)", backdropFilter: "blur(6px)",
              borderRadius: 999, border: "1px solid var(--border)", flexWrap: "wrap",
            }}>
              {[
                { color: "var(--green)", label: "Completed" },
                { color: "var(--blue)", label: "Running" },
                { color: "var(--amber)", label: "Awaiting" },
                { color: "var(--coral)", label: "Rejected" },
                { color: "var(--text-faint)", label: "Pending" },
              ].map(({ color, label }) => (
                <div key={label} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10.5, color: "var(--text-faint)" }}>
                  <span style={{ width: 7, height: 7, borderRadius: 999, background: color, display: "inline-block" }} />
                  {label}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column — state store + audit trail */}
        <aside style={{
          width: 344, flexShrink: 0, borderLeft: "1px solid var(--border)",
          background: "var(--bg-elev)", display: "flex", flexDirection: "column", minHeight: 0,
        }}>
          {/* State store header */}
          <div style={{
            display: "flex", alignItems: "center", gap: 9,
            padding: "14px 16px", borderBottom: "1px solid var(--border)",
          }}>
            <Database style={{ width: 16, height: 16, color: "var(--blue)" }} />
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", whiteSpace: "nowrap" }}>
              State Database Store
            </span>
            <span style={{
              marginLeft: "auto", fontSize: 10.5, fontFamily: "var(--font-mono)",
              background: "rgba(255,255,255,0.06)", color: "var(--text-dim)",
              padding: "2px 8px", borderRadius: 999,
            }}>
              {activeExec ? Object.keys(activeExec.state || {}).length : 0} keys
            </span>
          </div>

          {/* State values */}
          <div style={{ maxHeight: "42%", overflowY: "auto" }}>
            {activeExec?.state
              ? <StateStore state={activeExec.state} initialStateKeys={activeExec.initialStateKeys || []} />
              : (
                <div style={{ padding: "20px 16px", fontSize: 12, color: "var(--text-faint)", textAlign: "center" }}>
                  Start a run to see state values.
                </div>
              )
            }
          </div>

          {/* Audit trail header */}
          <div style={{
            display: "flex", alignItems: "center", gap: 9,
            padding: "14px 16px",
            borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)",
          }}>
            <Terminal style={{ width: 15, height: 15, color: "var(--text-dim)" }} />
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", whiteSpace: "nowrap" }}>
              Redacted Audit Trail
            </span>
            <span style={{
              marginLeft: "auto", fontSize: 10.5, fontFamily: "var(--font-mono)",
              background: "rgba(255,255,255,0.06)", color: "var(--text-dim)",
              padding: "2px 8px", borderRadius: 999,
            }}>
              {auditLogs.length}
            </span>
          </div>

          {/* Audit trail entries */}
          <div style={{ flex: 1, overflowY: "auto" }}>
            <AuditTrail logs={auditLogs} />
          </div>
        </aside>
      </div>

      {showStartModal && (
        <StartRunModal
          onClose={() => setShowStartModal(false)}
          onStart={handleStartSimulation}
          humans={humans}
          initialStateStr={initialStateStr}
          setInitialStateStr={setInitialStateStr}
          actorId={actorId}
          setActorId={setActorId}
          isStepMode={isStepMode}
          setIsStepMode={setIsStepMode}
        />
      )}
    </div>
  );
};
