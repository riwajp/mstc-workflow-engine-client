import React, { useState, useEffect } from "react";
import { Play, RotateCw, CheckCircle, XCircle, Clock, FileText, UserCheck, ShieldAlert, Award, ChevronDown, ChevronUp } from "lucide-react";
import api from "../api.js";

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
}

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
}) => {
  const [showNewSimModal, setShowNewSimModal] = useState(false);
  const [initialStateStr, setInitialStateStr] = useState("{\n  \n}");
  const [actorId, setActorId] = useState("");
  const [activeExec, setActiveExec] = useState<any | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [isStateOpen, setIsStateOpen] = useState(true);
  const [isLogsOpen, setIsLogsOpen] = useState(true);

  // New simulation step and human review states
  const [isStepMode, setIsStepMode] = useState(false);
  const [reviewComment, setReviewComment] = useState("");
  const [overrideDecision, setOverrideDecision] = useState("Approved");
  const [approvedLimit, setApprovedLimit] = useState("10000");

  // Initialize actorId to the first human in list
  useEffect(() => {
    if (humans && humans.length > 0 && !actorId) {
      setActorId(humans[0].id);
    }
  }, [humans, actorId]);

  // Find if any nodes are currently awaiting approval
  const awaitingApprovalNodes = activeExec
    ? Object.entries(activeExec.nodeStatuses)
        .filter(([_, status]) => status === "awaiting_approval")
        .map(([nodeId]) => {
          const nodeName = nodeDefinitions.find(n => n.id === nodeId.split("-")[0])?.name || nodeId;
          return { id: nodeId, name: nodeName };
        })
    : [];

  const currentNodeId = awaitingApprovalNodes[0]?.id;
  const currentNodeInWorkflow = currentWorkflow?.nodes?.find((n: any) => n.id === currentNodeId);
  const defaultAssigneeId = currentNodeInWorkflow?.assignedUser || "";

  // Auto-set the actorId to the default assignee if present
  useEffect(() => {
    if (defaultAssigneeId) {
      setActorId(defaultAssigneeId);
    }
  }, [defaultAssigneeId]);

  // Find predecessor nodes connected to this node and infer required skills
  const getRequiredSkillsForCurrentNode = () => {
    if (!currentNodeId || !currentWorkflow) return [];
    
    // Find predecessors of currentNodeId
    const incomingEdges = currentWorkflow.edges?.filter((e: any) => e.targetNodeId === currentNodeId) || [];
    const predecessors = incomingEdges.map((edge: any) => 
      currentWorkflow.nodes?.find((n: any) => n.id === edge.sourceNodeId)
    ).filter(Boolean);

    const inferredVerifierSkills = new Set<string>();
    
    // 1. Check current node's own implemented skills
    const selfSkills = currentNodeInWorkflow?.implementedSkills || [];
    for (const skillId of selfSkills) {
      const skill = skills.find((s: any) => s.agent_skill_id === skillId);
      if (skill?.verificationRequirement?.requiredSkills) {
        skill.verificationRequirement.requiredSkills.forEach((hs: string) => inferredVerifierSkills.add(hs));
      }
    }

    // 2. Check predecessors' implemented skills
    for (const predNode of predecessors) {
      const predDef = nodeDefinitions.find((def) => def.id === predNode.nodeDefinitionId);
      const predSkills = predNode.implementedSkills || predDef?.implementedSkills || [];
      for (const skillId of predSkills) {
        const skill = skills.find((s: any) => s.agent_skill_id === skillId);
        if (skill?.verificationRequirement?.requiredSkills) {
          skill.verificationRequirement.requiredSkills.forEach((hs: string) => inferredVerifierSkills.add(hs));
        }
      }
    }
    
    return Array.from(inferredVerifierSkills);
  };

  const requiredSkillsArray = getRequiredSkillsForCurrentNode();

  // Poll current execution state if running or paused (for step transitions)
  useEffect(() => {
    if (!activeExecutionId) {
      setActiveExec(null);
      setAuditLogs([]);
      return;
    }

    const fetchExecDetails = () => {
      api.getExecution(activeExecutionId)
        .then((data) => setActiveExec(data))
        .catch(console.error);

      api.getAuditLogs(activeExecutionId)
        .then((data) => setAuditLogs(data.reverse())) // Show newest first
        .catch(console.error);
    };

    fetchExecDetails();
    const interval = setInterval(() => {
      if (activeExec?.status === "running" || activeExec?.status === "paused") {
        fetchExecDetails();
        refreshExecutions();
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [activeExecutionId, activeExec?.status]);

  const handleStartSimulation = async () => {
    try {
      let parsedState = {};
      try {
        parsedState = JSON.parse(initialStateStr);
      } catch (err) {
        alert("Invalid initial state JSON");
        return;
      }

      const exec = await api.executeWorkflow(workflowId, workflowVersion, parsedState, actorId, isStepMode, currentWorkflow);
      setActiveExecutionId(exec.id);
      setShowNewSimModal(false);
      refreshExecutions();
    } catch (err: any) {
      alert(`Failed to start simulation: ${err?.response?.data?.error || err.message}`);
    }
  };

  const handleApproveNode = async (nodeId: string) => {
    if (!activeExecutionId) return;
    try {
      const reviewData = {
        reviewerComment: reviewComment,
        overrideDecision: overrideDecision,
        approvedLimit: parseFloat(approvedLimit) || 0,
        reviewedAt: new Date().toISOString(),
        reviewedBy: actorId
      };
      await api.approveNode(activeExecutionId, nodeId, actorId, reviewData);
      
      // Clear comments after successful submission
      setReviewComment("");
      
      // Immediately refresh details
      const details = await api.getExecution(activeExecutionId);
      setActiveExec(details);
      const logs = await api.getAuditLogs(activeExecutionId);
      setAuditLogs(logs.reverse());
      refreshExecutions();
    } catch (err: any) {
      alert(`Approval Failed: ${err?.response?.data?.error || err.message}`);
    }
  };

  const handleStepExecution = async () => {
    if (!activeExecutionId) return;
    try {
      await api.stepExecution(activeExecutionId, actorId);
      const details = await api.getExecution(activeExecutionId);
      setActiveExec(details);
      const logs = await api.getAuditLogs(activeExecutionId);
      setAuditLogs(logs.reverse());
      refreshExecutions();
    } catch (err: any) {
      alert(`Step Failed: ${err?.response?.data?.error || err.message}`);
    }
  };

  const handleRejectNode = async (nodeId: string) => {
    if (!activeExecutionId) return;
    const reason = prompt("Enter rejection comment / reason:") || "Human approval rejected";
    try {
      await api.rejectNode(activeExecutionId, nodeId, actorId, reason);
      const details = await api.getExecution(activeExecutionId);
      setActiveExec(details);
      const logs = await api.getAuditLogs(activeExecutionId);
      setAuditLogs(logs.reverse());
      refreshExecutions();
    } catch (err: any) {
      alert(`Rejection Failed: ${err?.response?.data?.error || err.message}`);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return (
          <span className="flex items-center space-x-1 bg-green-950 border border-green-800 text-green-400 text-xs px-2.5 py-0.5 rounded-full font-mono font-medium capitalize">
            <CheckCircle className="w-3 h-3" />
            <span>Completed</span>
          </span>
        );
      case "failed":
        return (
          <span className="flex items-center space-x-1 bg-red-950 border border-red-800 text-red-400 text-xs px-2.5 py-0.5 rounded-full font-mono font-medium capitalize">
            <XCircle className="w-3 h-3" />
            <span>Failed</span>
          </span>
        );
      case "running":
        return (
          <span className="flex items-center space-x-1 bg-blue-950 border border-blue-800 text-blue-400 text-xs px-2.5 py-0.5 rounded-full font-mono font-medium capitalize animate-pulse">
            <Clock className="w-3 h-3" />
            <span>Executing</span>
          </span>
        );
      case "paused":
        return (
          <span className="flex items-center space-x-1 bg-amber-950 border border-amber-800 text-amber-400 text-xs px-2.5 py-0.5 rounded-full font-mono font-medium capitalize">
            <Clock className="w-3 h-3" />
            <span>Awaiting Approval</span>
          </span>
        );
      default:
        return (
          <span className="bg-zinc-800 border border-zinc-700 text-zinc-400 text-xs px-2.5 py-0.5 rounded-full font-mono font-medium capitalize">
            {status}
          </span>
        );
    }
  };

  const getLogActionIcon = (action: string) => {
    if (action.includes("failed")) return <XCircle className="w-3.5 h-3.5 text-red-400" />;
    if (action.includes("completed")) return <CheckCircle className="w-3.5 h-3.5 text-green-400" />;
    if (action.includes("approval.requested")) return <ShieldAlert className="w-3.5 h-3.5 text-amber-400 animate-bounce" />;
    if (action.includes("approval.granted")) return <UserCheck className="w-3.5 h-3.5 text-sky-400" />;
    return <Clock className="w-3.5 h-3.5 text-zinc-500" />;
  };

  return (
    <aside className="w-80 bg-zinc-900 border-l border-zinc-800 flex flex-col h-full select-none shadow-2xl z-10 font-sans">
      {/* Simulation Header / Execution Switcher */}
      <div className="p-4 border-b border-zinc-800 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-heading font-semibold text-font-white tracking-wider uppercase flex items-center space-x-2">
            <Play className="w-4 h-4 text-brand-green" />
            <span>Simulation Suite</span>
          </h3>
          <button
            onClick={() => setShowNewSimModal(true)}
            className="text-[10px] bg-brand-green/10 hover:bg-brand-green/20 text-brand-green border border-brand-green/20 px-2 py-1.5 rounded-lg transition-colors cursor-pointer font-semibold uppercase"
          >
            + Start Run
          </button>
        </div>

        {/* List of executions dropdown */}
        <div className="space-y-1">
          <label className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">
            Select Simulation Run
          </label>
          <select
            value={activeExecutionId || ""}
            onChange={(e) => setActiveExecutionId(e.target.value || null)}
            className="w-full bg-zinc-950 text-xs text-font-white border border-zinc-800 hover:border-zinc-700 rounded-lg p-2 focus:outline-none transition-all font-sans"
          >
            <option value="">-- No Run Selected --</option>
            {executions
              .filter((ex) => ex.workflowId === workflowId || ex.workflowId === `${workflowId}-deployed`)
              .map((ex) => {
                const isProd = ex.workflowId.endsWith("-deployed") || ex.initiatedBy === "trigger-api";
                const label = isProd ? "⚡ Webhook/Prod" : "🛠️ Sim";
                return (
                  <option key={ex.id} value={ex.id}>
                    [{label}] {ex.id.substring(0, 8)} ({ex.status}) - {new Date(ex.startedAt || ex.createdAt || Date.now()).toLocaleTimeString()}
                  </option>
                );
              })}
          </select>
        </div>
      </div>

      {activeExec ? (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          {/* Execution metadata card */}
          <div className="bg-zinc-950 border border-zinc-850 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-zinc-500 font-mono">Run ID: {activeExec.id.substring(0, 8)}</span>
              {getStatusBadge(activeExec.status)}
            </div>
            
            {/* Force refresh state */}
            {activeExec.status === "running" && (
              <div className="text-[10px] text-zinc-500 flex items-center space-x-1.5 animate-pulse">
                <RotateCw className="w-3 h-3 animate-spin text-brand-green" />
                <span>Running ticks in background...</span>
              </div>
            )}
          </div>

          {/* Step Controls */}
          {activeExec.isStepMode && (activeExec.status === "paused" || activeExec.status === "running") && (
            <div className="bg-zinc-950 border border-zinc-850 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Step Execution</span>
                <span className="text-[9px] bg-zinc-900 text-amber-400 border border-amber-900/50 px-1.5 py-0.5 rounded font-mono font-semibold">
                  Step Mode
                </span>
              </div>
              <button
                onClick={handleStepExecution}
                disabled={activeExec.status !== "paused" || awaitingApprovalNodes.length > 0}
                className="w-full bg-brand-green hover:bg-brand-green/90 disabled:bg-zinc-900 text-font-black disabled:text-zinc-650 font-bold py-2 rounded-lg text-xs flex items-center justify-center space-x-1.5 transition-all shadow-md shadow-brand-green/5 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer border-0 outline-none"
              >
                <Play className="w-3.5 h-3.5 fill-font-black" />
                <span>Execute Next Step</span>
              </button>
              {awaitingApprovalNodes.length > 0 && (
                <p className="text-[9px] text-amber-500/80 leading-relaxed font-sans">
                  ⚠️ Action Required: Provide human approval input below to unblock step execution.
                </p>
              )}
            </div>
          )}

          {/* Gated approval notifications */}
          {awaitingApprovalNodes.map((node) => (
            <div key={node.id} className="bg-amber-950/20 border border-amber-900/40 rounded-xl p-3.5 space-y-3 animate-slide-in">
              <div className="flex items-start space-x-2.5">
                <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-semibold text-amber-400">Approval Required</h4>
                  <p className="text-[10px] text-zinc-400 mt-1 leading-relaxed">
                    Execution is paused at <span className="font-mono text-font-white font-semibold">{node.name}</span>.
                  </p>
                </div>
              </div>

              {/* Set Acting Credentials */}
              <div className="space-y-1.5 bg-zinc-950 p-2.5 rounded-lg border border-zinc-900 text-[10px]">
                <span className="text-zinc-400 font-bold block mb-1">Acting Human Verifier</span>
                
                {/* Required Skills Display */}
                {requiredSkillsArray.length > 0 && (
                  <div className="mb-2">
                    <span className="text-[8.5px] text-zinc-500 uppercase font-mono block">Required Skills:</span>
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {requiredSkillsArray.map((hs) => (
                        <span key={hs} className="text-[7.5px] px-1 bg-amber-950/40 text-amber-400 border border-amber-900/30 rounded font-mono">
                          {hs}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <select
                  value={actorId}
                  onChange={(e) => setActorId(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 text-[10px] text-font-white rounded p-1.5 focus:outline-none font-mono"
                >
                  <option value="">-- Select Verifier --</option>
                  {humans.map((h: any) => {
                    const isQualified = requiredSkillsArray.every((reqSkill) =>
                      h.skills?.includes(reqSkill)
                    );
                    return (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.level || "L1"}) {isQualified ? "✓ Qualified" : "⚠ Unqualified"}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Review Input Box Form */}
              <div className="space-y-2 bg-zinc-950 p-2.5 rounded-lg border border-zinc-900 text-[10px]">
                <span className="text-zinc-400 font-bold block">Analyst Review Board</span>
                
                {/* Custom Review Variables */}
                <div className="space-y-1.5 mt-1">
                  <div>
                    <label className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider block">Decision Override</label>
                    <select
                      value={overrideDecision}
                      onChange={(e) => setOverrideDecision(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 text-[10px] text-font-white rounded p-1 focus:outline-none"
                    >
                      <option value="Approved">Standard Approval</option>
                      <option value="Approved With Limits">Conditional Approval</option>
                      <option value="High Risk Watch">Escalated Watchlist</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider block">Approved Limit ($)</label>
                    <input
                      type="number"
                      value={approvedLimit}
                      onChange={(e) => setApprovedLimit(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 text-[10px] text-font-white rounded p-1 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider block">Review Comments / Justification</label>
                    <textarea
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      rows={2}
                      placeholder="Enter verification notes..."
                      className="w-full bg-zinc-900 border border-zinc-800 text-[10px] text-font-white rounded p-1.5 resize-none focus:outline-none focus:border-brand-green/30"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  onClick={() => handleApproveNode(node.id)}
                  className="bg-brand-green hover:bg-brand-green/90 text-font-black font-bold py-2 rounded-lg text-[11px] flex items-center justify-center space-x-1 transition-all cursor-pointer border-0 outline-none"
                >
                  <UserCheck className="w-3.5 h-3.5 text-font-black font-bold" />
                  <span>Approve</span>
                </button>
                <button
                  onClick={() => handleRejectNode(node.id)}
                  className="bg-red-650 hover:bg-red-700 text-font-white font-semibold py-2 rounded-lg text-[11px] flex items-center justify-center space-x-1 transition-all border border-red-800 cursor-pointer outline-none"
                >
                  <XCircle className="w-3.5 h-3.5 text-font-white" />
                  <span>Reject</span>
                </button>
              </div>
            </div>
          ))}

          {/* Collapsible database store viewer */}
          <div className="border border-zinc-800/80 rounded-xl overflow-hidden bg-zinc-950/20">
            <button
              onClick={() => setIsStateOpen(!isStateOpen)}
              className="w-full bg-zinc-950/80 px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-zinc-300 border-b border-zinc-800 font-heading tracking-wide cursor-pointer outline-none border-0"
            >
              <span className="flex items-center space-x-2">
                <FileText className="w-4 h-4 text-zinc-400" />
                <span>State Database Store</span>
              </span>
              {isStateOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {isStateOpen && (
              <div className="p-3 bg-zinc-950/40 text-[10px] font-sans leading-relaxed text-zinc-300 space-y-3 max-h-60 overflow-y-auto custom-scrollbar">
                {Object.keys(activeExec.state).length === 0 ? (
                  <span className="text-zinc-650 italic font-mono">State database is currently empty</span>
                ) : (
                  <>
                    {/* Input keys */}
                    <div>
                      <div className="text-[9px] font-bold text-green-500 uppercase tracking-widest mb-1.5 flex items-center space-x-1">
                        <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                        <span>Initial Input Data</span>
                      </div>
                      <div className="bg-zinc-950 border border-green-950/40 rounded-lg p-2 font-mono text-[9px] space-y-1 text-green-200/90">
                        {Object.keys(activeExec.state).filter(k => (activeExec.initialStateKeys || []).includes(k)).length === 0 ? (
                          <span className="text-zinc-600 italic">No input data keys</span>
                        ) : (
                          Object.keys(activeExec.state)
                            .filter(k => (activeExec.initialStateKeys || []).includes(k))
                            .map(k => (
                              <div key={k} className="flex justify-between border-b border-zinc-900/40 pb-0.5 last:border-0 last:pb-0">
                                <span className="text-zinc-400">{k}:</span>
                                <span className="font-semibold text-right">{JSON.stringify(activeExec.state[k])}</span>
                              </div>
                            ))
                        )}
                      </div>
                    </div>

                    {/* Generated/Workflow output keys */}
                    <div>
                      <div className="text-[9px] font-bold text-blue-500 uppercase tracking-widest mb-1.5 flex items-center space-x-1">
                        <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                        <span>Engine Outputs / State Updates</span>
                      </div>
                      <div className="bg-zinc-950 border border-blue-950/40 rounded-lg p-2 font-mono text-[9px] space-y-1 text-blue-200/90 font-medium">
                        {Object.keys(activeExec.state).filter(k => !(activeExec.initialStateKeys || []).includes(k)).length === 0 ? (
                          <span className="text-zinc-650 italic">No generated keys yet</span>
                        ) : (
                          Object.keys(activeExec.state)
                            .filter(k => !(activeExec.initialStateKeys || []).includes(k))
                            .map(k => (
                              <div key={k} className="flex justify-between border-b border-zinc-900/40 pb-0.5 last:border-0 last:pb-0">
                                <span className="text-zinc-400">{k}:</span>
                                <span className="font-semibold text-right text-sky-300">{JSON.stringify(activeExec.state[k])}</span>
                              </div>
                            ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Collapsible Audit logs trail */}
          <div className="border border-zinc-800/80 rounded-xl overflow-hidden bg-zinc-950/20">
            <button
              onClick={() => setIsLogsOpen(!isLogsOpen)}
              className="w-full bg-zinc-950/80 px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-zinc-300 border-b border-zinc-800 font-heading tracking-wide cursor-pointer outline-none border-0"
            >
              <span className="flex items-center space-x-2">
                <Award className="w-4 h-4 text-zinc-400" />
                <span>Redacted Audit Trail</span>
              </span>
              {isLogsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {isLogsOpen && (
              <div className="p-3 bg-zinc-950/40 text-[10px] space-y-3.5 max-h-60 overflow-y-auto custom-scrollbar">
                {auditLogs.length === 0 ? (
                  <span className="text-zinc-650 italic">No audit trail logged yet</span>
                ) : (
                  auditLogs.map((log) => (
                    <div key={log.id} className="border-b border-zinc-850/60 pb-2.5 last:border-0 last:pb-0 font-sans space-y-1">
                      <div className="flex items-start justify-between">
                        <span className="font-mono text-[9px] text-zinc-500">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                        <span className="text-[8px] bg-zinc-900 px-1 rounded border border-zinc-850 font-mono text-zinc-400">
                          {log.actorId || "System"}
                        </span>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        {getLogActionIcon(log.action)}
                        <span className="text-[10px] font-semibold text-font-white uppercase tracking-wider font-mono">
                          {log.action.replace("node.", "Node: ").replace("workflow.", "Workflow: ")}
                        </span>
                      </div>
                      {/* State details */}
                      {log.metadata && (
                        <div className="bg-zinc-950/70 p-2 rounded border border-zinc-900 font-mono text-[9px] text-zinc-400 max-h-24 overflow-y-auto custom-scrollbar">
                          {log.metadata.error && (
                            <span className="text-red-400 block font-semibold">Error: {log.metadata.error}</span>
                          )}
                          {log.metadata.state && (
                            <pre>{JSON.stringify(log.metadata.state, null, 2)}</pre>
                          )}
                          {log.metadata.nodeId && (
                            <div>Node: {log.metadata.nodeId}</div>
                          )}
                          {log.metadata.requiredSkills && (
                            <div className="text-amber-400">Required Skills: {log.metadata.requiredSkills.join(", ")}</div>
                          )}
                          {/* Generic values */}
                          {!log.metadata.state && Object.entries(log.metadata)
                            .filter(([k]) => k !== "error" && k !== "nodeId" && k !== "requiredSkills")
                            .map(([k, v]) => (
                              <div key={k} className="truncate">
                                {k}: {typeof v === "object" ? JSON.stringify(v) : String(v)}
                              </div>
                            ))
                          }
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-zinc-500 font-sans space-y-2">
          <Play className="w-10 h-10 text-zinc-800 animate-pulse" />
          <h4 className="text-xs font-semibold text-zinc-400 font-heading uppercase tracking-wider">No active simulation selected</h4>
          <p className="text-[10px] text-zinc-650 max-w-[200px] leading-relaxed">
            Select a past simulation run from the dropdown or click "+ Start Run" to execute a new workflow thread.
          </p>
        </div>
      )}

      {/* Start Simulation Modal Overlay */}
      {showNewSimModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-slide-in">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-[450px] p-6 shadow-2xl flex flex-col space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-sm font-heading font-semibold text-font-white tracking-wider uppercase">
                Configure New Simulation Run
              </h3>
              <button
                onClick={() => setShowNewSimModal(false)}
                className="text-zinc-500 hover:text-font-white bg-zinc-950 p-1.5 rounded-lg border border-zinc-850 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>

            {/* Actor configuration */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-zinc-450 uppercase tracking-wider block">
                Initiating User / Actor ID
              </label>
              <select
                value={actorId}
                onChange={(e) => setActorId(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 text-xs text-font-white rounded-lg p-2.5 focus:outline-none focus:border-brand-green/60 font-mono"
              >
                {humans.map((h: any) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.level || "L1"}) - {h.id}
                  </option>
                ))}
              </select>
            </div>

            {/* JSON State Editor */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-zinc-450 uppercase tracking-wider block">
                Initial State Database (JSON)
              </label>
              <textarea
                value={initialStateStr}
                onChange={(e) => setInitialStateStr(e.target.value)}
                rows={7}
                className="w-full bg-zinc-950 border border-zinc-800 hover:border-zinc-750 focus:border-brand-green/60 rounded-lg p-3 text-xs font-mono text-zinc-300 focus:outline-none resize-none custom-scrollbar"
              />
            </div>

            {/* Step-by-Step execution toggle */}
            <div className="flex items-center space-x-2.5 bg-zinc-950 border border-zinc-800 rounded-lg p-2.5">
              <input
                type="checkbox"
                id="isStepModeCheckbox"
                checked={isStepMode}
                onChange={(e) => setIsStepMode(e.target.checked)}
                className="w-4 h-4 rounded border-zinc-850 bg-zinc-900 text-brand-green focus:ring-brand-green/20"
              />
              <label htmlFor="isStepModeCheckbox" className="text-[10px] font-semibold text-font-white select-none cursor-pointer">
                Execute Step-by-Step (Manual simulation stepping)
              </label>
            </div>

            <div className="flex justify-end space-x-3 pt-2">
              <button
                onClick={() => setShowNewSimModal(false)}
                className="bg-zinc-850 hover:bg-zinc-800 text-font-white text-xs font-medium px-4 py-2.5 rounded-lg transition-colors cursor-pointer border border-zinc-750"
              >
                Cancel
              </button>
              <button
                onClick={handleStartSimulation}
                className="bg-brand-green hover:bg-brand-green/90 text-font-black font-semibold text-xs px-5 py-2.5 rounded-lg transition-all shadow-md shadow-brand-green/10 cursor-pointer"
              >
                Launch Execution Thread
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
