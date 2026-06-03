import React, { useState, useEffect } from "react";
import {
  ArrowLeft, Play, Edit2, Terminal, Layers, Cpu,
  UserCheck, Activity, AlertCircle,
  Clock, Copy, Sparkles, Code, PlayCircle, Eye, ChevronDown, ChevronUp, Database, FileText
} from "lucide-react";
import { api } from "../api";

interface WorkflowDocsProps {
  workflow: any;
  onBack: () => void;
  onEdit: () => void;
  onSimulate: () => void;
  onSelectExecution: (executionId: string) => void;
}

export const WorkflowDocs: React.FC<WorkflowDocsProps> = ({
  workflow,
  onBack,
  onEdit,
  onSimulate,
  onSelectExecution
}) => {
  const [executions, setExecutions] = useState<any[]>([]);
  const [loadingExecs, setLoadingExecs] = useState(true);
  const [triggerPayload, setTriggerPayload] = useState<Record<string, string>>({});
  const [triggerResponse, setTriggerResponse] = useState<any>(null);
  const [triggering, setTriggering] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [expandedExecutionId, setExpandedExecutionId] = useState<string | null>(null);
  const [expandedExecutionDetails, setExpandedExecutionDetails] = useState<any | null>(null);
  const [expandedAuditLogs, setExpandedAuditLogs] = useState<any[]>([]);
  const [loadingExecutionDetails, setLoadingExecutionDetails] = useState(false);

  // Identify trigger node
  const triggerNode = workflow.nodes?.find(
    (n: any) => n.nodeDefinitionId === "NODE-TRIGGER"
  );
  
  const triggerId = triggerNode?.triggerId || "not-configured";
  const triggerParams = triggerNode?.triggerParams || {};

  useEffect(() => {
    // Initialize trigger parameters state
    const initialParams: Record<string, string> = {};
    // Handle both object format (new) and array format (old)
    if (Array.isArray(triggerParams)) {
      triggerParams.forEach((param: string) => {
        initialParams[param] = "";
      });
    } else if (typeof triggerParams === 'object' && triggerParams !== null) {
      Object.keys(triggerParams).forEach((param: string) => {
        initialParams[param] = "";
      });
    }
    setTriggerPayload(initialParams);

    // Fetch executions
    loadExecutions();
  }, [workflow.id, triggerNode]);

  const loadExecutions = async () => {
    try {
      setLoadingExecs(true);
      const allExecs = await api.listExecutions();
      // Filter executions belonging to this workflow (both simulations and production/webhook executions)
      const filtered = allExecs.filter(
        (exec: any) => exec.workflowId === workflow.id || exec.workflowId === `${workflow.id}-deployed`
      );
      setExecutions(filtered.sort((a: any, b: any) =>
        new Date(b.startedAt || b.createdAt).getTime() - new Date(a.startedAt || a.createdAt).getTime()
      ));
    } catch (err) {
      console.error("Failed to load executions:", err);
    } finally {
      setLoadingExecs(false);
    }
  };

  const loadExecutionDetails = async (executionId: string) => {
    try {
      setLoadingExecutionDetails(true);
      const [details, logs] = await Promise.all([
        api.getExecution(executionId),
        api.getAuditLogs(executionId)
      ]);
      setExpandedExecutionDetails(details);
      setExpandedAuditLogs(logs);
    } catch (err) {
      console.error("Failed to load execution details:", err);
    } finally {
      setLoadingExecutionDetails(false);
    }
  };

  const toggleExecutionExpansion = (executionId: string) => {
    if (expandedExecutionId === executionId) {
      setExpandedExecutionId(null);
      setExpandedExecutionDetails(null);
      setExpandedAuditLogs([]);
    } else {
      setExpandedExecutionId(executionId);
      loadExecutionDetails(executionId);
    }
  };

  const handleInputChange = (param: string, value: string) => {
    setTriggerPayload(prev => ({ ...prev, [param]: value }));
  };

  const handleTriggerWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!triggerNode || triggerId === "not-configured") {
      alert("Trigger node not configured correctly.");
      return;
    }

    try {
      setTriggering(true);
      setTriggerResponse(null);

      // Convert payload values to numbers/booleans if appropriate for convenience
      const processedPayload: Record<string, any> = {};
      Object.entries(triggerPayload).forEach(([key, val]) => {
        if (val.trim() === "") {
          processedPayload[key] = null;
        } else if (!isNaN(Number(val))) {
          processedPayload[key] = Number(val);
        } else if (val.toLowerCase() === "true") {
          processedPayload[key] = true;
        } else if (val.toLowerCase() === "false") {
          processedPayload[key] = false;
        } else {
          processedPayload[key] = val;
        }
      });

      const response = await api.triggerWorkflow(triggerId, processedPayload);
      setTriggerResponse({ success: true, data: response });
      
      // Reload executions list
      setTimeout(() => {
        loadExecutions();
      }, 500);
    } catch (err: any) {
      setTriggerResponse({ 
        success: false, 
        error: err?.response?.data?.error || err.message || String(err) 
      });
    } finally {
      setTriggering(false);
    }
  };

  // Generate Curl Command
  const curlCommand = `curl -X POST http://localhost:3000/api/v1/workflow-engine/triggers/${triggerId} \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(triggerPayload, null, 2)}'`;

  const copyCurlToClipboard = () => {
    navigator.clipboard.writeText(curlCommand);
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "N/A";
    const date = new Date(dateStr);
    return date.toLocaleString();
  };

  // Classify nodes
  const nodes = workflow.nodes || [];
  const startNode = nodes.find((n: any) => n.isStartNode);
  
  return (
    <div className="flex-1 bg-zinc-950 overflow-y-auto px-8 py-8 text-font-white select-text">
      {/* Top Breadcrumb & Controls */}
      <div className="flex justify-between items-center mb-8 border-b border-zinc-900 pb-5">
        <div className="flex items-center space-x-4">
          <button 
            onClick={onBack}
            className="p-2 hover:bg-zinc-900 border border-zinc-900 rounded-xl transition-colors cursor-pointer text-zinc-400 hover:text-font-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center space-x-2.5">
              <h1 className="text-2xl font-bold text-font-white font-heading tracking-tight">{workflow.name}</h1>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${
                workflow.version === "0.0.0-draft" 
                  ? "bg-zinc-900 text-zinc-400 border-zinc-800" 
                  : "bg-brand-green/5 text-brand-green border-brand-green/20"
              }`}>
                {workflow.version === "0.0.0-draft" ? "Draft" : `v${workflow.version}`}
              </span>
            </div>
            <p className="text-zinc-400 text-sm mt-1">{workflow.description || "No description provided."}</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={onEdit}
            className="flex items-center space-x-2 px-4 py-2 border border-zinc-900 hover:border-zinc-800 hover:bg-zinc-900/60 rounded-xl transition-all cursor-pointer text-sm font-semibold text-zinc-300 hover:text-font-white"
          >
            <Edit2 className="w-4 h-4" />
            <span>Edit Workflow</span>
          </button>
          <button
            onClick={onSimulate}
            className="flex items-center space-x-2 px-5 py-2 bg-brand-green text-zinc-950 hover:bg-brand-green/90 rounded-xl transition-all font-semibold cursor-pointer text-sm shadow-lg shadow-brand-green/10"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Simulate Workflow</span>
          </button>
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Left 2 Columns: Documentation and Node Details */}
        <div className="xl:col-span-2 space-y-8">
          
          {/* Workflow Summary / Core Info */}
          <div className="bg-zinc-900/25 border border-zinc-900 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-font-white mb-4 flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-brand-green" />
              <span>Workflow Overview</span>
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-4">
              <div className="bg-zinc-950/40 p-4 border border-zinc-900 rounded-xl">
                <span className="text-xs text-zinc-555 block mb-1">Total Nodes</span>
                <span className="text-xl font-bold text-font-white">{nodes.length}</span>
              </div>
              <div className="bg-zinc-950/40 p-4 border border-zinc-900 rounded-xl">
                <span className="text-xs text-zinc-555 block mb-1">Total Edges</span>
                <span className="text-xl font-bold text-font-white">{workflow.edges?.length || 0}</span>
              </div>
              <div className="bg-zinc-950/40 p-4 border border-zinc-900 rounded-xl">
                <span className="text-xs text-zinc-555 block mb-1">Primary Entry Node</span>
                <span className="text-xs font-bold text-brand-green truncate block mt-1" title={startNode?.label || startNode?.id}>
                  {startNode?.label || startNode?.id || "None"}
                </span>
              </div>
              <div className="bg-zinc-950/40 p-4 border border-zinc-900 rounded-xl">
                <span className="text-xs text-zinc-555 block mb-1">Last Updated</span>
                <span className="text-xs font-semibold text-zinc-300 block mt-1">
                  {formatDate(workflow.updatedAt)}
                </span>
              </div>
            </div>
          </div>

          {/* Node Breakdown */}
          <div className="bg-zinc-900/25 border border-zinc-900 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-font-white mb-6 flex items-center space-x-2">
              <Layers className="w-5 h-5 text-brand-green" />
              <span>Node Breakdown & Specifications</span>
            </h2>

            <div className="space-y-4">
              {nodes.map((node: any) => {
                const isTrigger = node.nodeDefinitionId === "NODE-TRIGGER";
                const isHuman = node.nodeDefinitionId === "NODE-HUMAN-REVIEW";
                const hasSkills = node.implementedSkills && node.implementedSkills.length > 0;

                return (
                  <div key={node.id} className="bg-zinc-950/30 border border-zinc-900/80 rounded-xl p-5 hover:border-zinc-800 transition-colors">
                    <div className="flex justify-between items-start flex-wrap gap-2">
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-lg border ${
                          isTrigger 
                            ? "bg-purple-950/20 border-purple-500/20 text-purple-400"
                            : isHuman
                            ? "bg-amber-950/20 border-amber-500/20 text-amber-400"
                            : "bg-zinc-900 border-zinc-850 text-zinc-400"
                        }`}>
                          {isTrigger ? <Terminal className="w-4 h-4" /> : isHuman ? <UserCheck className="w-4 h-4" /> : <Cpu className="w-4 h-4" />}
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-font-white">{node.label || node.id}</h4>
                          <span className="text-[10px] text-zinc-555 font-mono uppercase tracking-wider">
                            ID: {node.id} • {node.nodeDefinitionId}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        {isHuman && (
                          <span className="text-[9px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider">
                            Requires Human Approval
                          </span>
                        )}
                        {!isHuman && !isTrigger && (
                          <span className="text-[9px] font-bold bg-brand-green/10 text-brand-green border border-brand-green/25 px-2 py-0.5 rounded-full uppercase tracking-wider">
                            Automated / Agent Node
                          </span>
                        )}
                        {isTrigger && (
                          <span className="text-[9px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/25 px-2 py-0.5 rounded-full uppercase tracking-wider">
                            Webhook Trigger
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Node Config */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-zinc-900/50 text-xs">
                      {/* Input Bindings */}
                      <div>
                        <span className="text-zinc-555 block mb-1 font-semibold">Inputs Mapped from State:</span>
                        {Object.keys(node.inputMappings || {}).length > 0 ? (
                          <div className="space-y-1 font-mono text-[11px] bg-zinc-950/60 p-2.5 rounded-lg border border-zinc-900">
                            {Object.entries(node.inputMappings).map(([k, v]) => (
                              <div key={k} className="flex justify-between">
                                <span className="text-zinc-400">{k}</span>
                                <span className="text-brand-green">{String(v)}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-zinc-555 italic">No input mapping configuration</span>
                        )}
                      </div>

                      {/* Output Bindings */}
                      <div>
                        <span className="text-zinc-555 block mb-1 font-semibold">Outputs Saved to State:</span>
                        {Object.keys(node.outputMappings || {}).length > 0 ? (
                          <div className="space-y-1 font-mono text-[11px] bg-zinc-950/60 p-2.5 rounded-lg border border-zinc-900">
                            {Object.entries(node.outputMappings).map(([k, v]) => (
                              <div key={k} className="flex justify-between">
                                <span className="text-zinc-400">{k}</span>
                                <span className="text-purple-400">{String(v)}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-zinc-555 italic">No output mapping configuration</span>
                        )}
                      </div>
                    </div>

                    {/* Skill verification */}
                    {hasSkills && (
                      <div className="mt-3.5 flex items-center space-x-2 bg-zinc-900/30 p-2 border border-zinc-900 rounded-lg">
                        <span className="text-[10px] text-zinc-555 font-semibold">Required Skills:</span>
                        <div className="flex flex-wrap gap-1.5">
                          {node.implementedSkills.map((skl: string) => (
                            <span key={skl} className="text-[9px] font-mono bg-zinc-950 px-2 py-0.5 rounded text-zinc-400 border border-zinc-900">
                              {skl}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 1 Column: Trigger Instructions, Test Trigger, & Run History */}
        <div className="space-y-8">
          
          {/* Trigger Details & Interactive Webhook Testing */}
          <div className="bg-zinc-900/25 border border-zinc-900 rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />
            
            <h2 className="text-lg font-bold text-font-white mb-3.5 flex items-center space-x-2">
              <Terminal className="w-5 h-5 text-purple-400" />
              <span>Webhook Trigger Integration</span>
            </h2>

            {triggerNode ? (
              <div className="space-y-5">
                <div>
                  <span className="text-[10px] text-zinc-555 block mb-1 uppercase font-semibold">Trigger ID (Endpoint slug)</span>
                  <div className="bg-zinc-950 font-mono text-xs px-3 py-2 rounded-lg border border-zinc-900 flex justify-between items-center text-purple-400 font-semibold select-all">
                    <span>{triggerId}</span>
                  </div>
                </div>

                {/* API Request Docs */}
                <div className="space-y-2">
                  <span className="text-[10px] text-zinc-555 block uppercase font-semibold">Trigger URL (POST)</span>
                  <div className="bg-zinc-950 font-mono text-[11px] p-2.5 rounded-lg border border-zinc-900 break-all select-all text-zinc-300">
                    http://localhost:3000/api/v1/workflow-engine/triggers/{triggerId}
                  </div>
                </div>

                {/* Curl Box */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] text-zinc-555 uppercase font-semibold">CLI Curl Sample</span>
                    <button 
                      onClick={copyCurlToClipboard}
                      className="text-[10px] text-zinc-400 hover:text-font-white flex items-center space-x-1 hover:bg-zinc-900 px-2 py-0.5 rounded transition-colors cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copiedCurl ? "Copied!" : "Copy"}</span>
                    </button>
                  </div>
                  <pre className="bg-zinc-950 font-mono text-[10px] p-3 rounded-lg border border-zinc-900 overflow-x-auto text-zinc-400 leading-normal max-h-48">
                    {curlCommand}
                  </pre>
                </div>

                {/* Interactive Test Form */}
                <div className="pt-4 border-t border-zinc-900/60">
                  <h3 className="text-xs font-bold text-font-white mb-3 flex items-center space-x-1.5">
                    <Code className="w-3.5 h-3.5 text-brand-green" />
                    <span>Live Testing Webhook Payload</span>
                  </h3>
                  
                  <form onSubmit={handleTriggerWorkflow} className="space-y-3">
                    {(Array.isArray(triggerParams) ? triggerParams.length > 0 : Object.keys(triggerParams).length > 0) ? (
                      <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                        {(Array.isArray(triggerParams) ? triggerParams : Object.keys(triggerParams)).map((param: string) => (
                          <div key={param}>
                            <label className="text-[10px] text-zinc-400 font-mono block mb-1">{param}</label>
                            <input
                              type="text"
                              value={triggerPayload[param] || ""}
                              onChange={(e) => handleInputChange(param, e.target.value)}
                              placeholder={`Enter ${param}...`}
                              className="w-full bg-zinc-950 border border-zinc-900 hover:border-zinc-800 focus:border-brand-green text-xs rounded-lg px-3 py-2 text-font-white transition-colors outline-none font-mono"
                            />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-555 italic mb-2">No specific parameters required. Trigger node has an empty parameter registry list.</p>
                    )}

                    <button 
                      type="submit" 
                      disabled={triggering}
                      className="w-full mt-2 py-2 px-4 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-900/40 text-font-white disabled:text-zinc-555 font-bold rounded-xl text-xs transition-colors flex items-center justify-center space-x-2 cursor-pointer shadow-lg shadow-purple-600/10"
                    >
                      {triggering ? (
                        <>
                          <Activity className="w-3.5 h-3.5 animate-spin" />
                          <span>Triggering Workflow...</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle className="w-3.5 h-3.5 fill-current" />
                          <span>Fire Webhook Trigger</span>
                        </>
                      )}
                    </button>
                  </form>

                  {/* Trigger Response Display */}
                  {triggerResponse && (
                    <div className={`mt-4 p-3 rounded-xl border text-xs leading-normal font-mono overflow-x-auto max-h-48 ${
                      triggerResponse.success 
                        ? "bg-brand-green/5 border-brand-green/20 text-brand-green" 
                        : "bg-red-500/5 border-red-500/20 text-red-400"
                    }`}>
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="font-bold uppercase text-[9px] tracking-wider">
                          {triggerResponse.success ? "HTTP 201 Created" : "HTTP 400 Bad Request"}
                        </span>
                        {triggerResponse.success && (
                          <button 
                            onClick={() => onSelectExecution(triggerResponse.data.executionId)}
                            className="bg-brand-green text-zinc-950 font-bold px-2 py-0.5 rounded text-[10px] hover:bg-brand-green/80 flex items-center space-x-1 cursor-pointer transition-colors"
                          >
                            <Eye className="w-2.5 h-2.5" />
                            <span>View Simulation</span>
                          </button>
                        )}
                      </div>
                      <pre className="text-[10px]">{JSON.stringify(triggerResponse.error || triggerResponse.data, null, 2)}</pre>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-6 border border-zinc-900 border-dashed rounded-xl">
                <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                <h4 className="font-bold text-sm text-font-white">Missing Trigger Node</h4>
                <p className="text-xs text-zinc-555 max-w-[200px] mx-auto mt-1 leading-normal">
                  Every start node must be preceded by a Trigger Node. Please add a trigger node in the editor to deploy this workflow via Webhooks.
                </p>
              </div>
            )}
          </div>

          {/* Active Instances & Executions History */}
          <div className="bg-zinc-900/25 border border-zinc-900 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-font-white flex items-center space-x-2">
                <Activity className="w-5 h-5 text-brand-green" />
                <span>Active Instances & History</span>
              </h2>
              <button
                onClick={loadExecutions}
                className="text-[10px] text-zinc-555 hover:text-font-white transition-colors cursor-pointer"
                title="Refresh Executions"
              >
                Refresh
              </button>
            </div>

            {/* Quick Trigger Form */}
            {triggerNode && triggerId !== "not-configured" && (
              <div className="mb-6 p-4 bg-zinc-950/40 border border-zinc-900 rounded-xl">
                <h3 className="text-xs font-bold text-font-white mb-3 flex items-center space-x-2">
                  <PlayCircle className="w-3.5 h-3.5 text-brand-green" />
                  <span>Quick Test Run</span>
                </h3>
                <form onSubmit={handleTriggerWorkflow} className="space-y-3">
                  {(Array.isArray(triggerParams) ? triggerParams.length > 0 : Object.keys(triggerParams).length > 0) ? (
                    <div className="space-y-2.5">
                      {(Array.isArray(triggerParams) ? triggerParams : Object.keys(triggerParams)).map((param: string) => (
                        <div key={param}>
                          <label className="text-[10px] text-zinc-400 font-mono block mb-1">{param}</label>
                          <input
                            type="text"
                            value={triggerPayload[param] || ""}
                            onChange={(e) => handleInputChange(param, e.target.value)}
                            placeholder={`Enter ${param}...`}
                            className="w-full bg-zinc-950 border border-zinc-900 hover:border-zinc-800 focus:border-brand-green text-xs rounded-lg px-3 py-2 text-font-white transition-colors outline-none font-mono"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-555 italic">No parameters required for this trigger.</p>
                  )}
                  <button
                    type="submit"
                    disabled={triggering}
                    className="w-full py-2 px-4 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-900/40 text-font-white disabled:text-zinc-555 font-bold rounded-xl text-xs transition-colors flex items-center justify-center space-x-2 cursor-pointer shadow-lg shadow-purple-600/10"
                  >
                    {triggering ? (
                      <>
                        <Activity className="w-3.5 h-3.5 animate-spin" />
                        <span>Triggering...</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>Trigger New Run</span>
                      </>
                    )}
                  </button>
                </form>
                {triggerResponse && (
                  <div className={`mt-3 p-3 rounded-lg border text-[10px] ${
                    triggerResponse.success
                      ? "bg-brand-green/5 border-brand-green/20 text-brand-green"
                      : "bg-red-500/5 border-red-500/20 text-red-400"
                  }`}>
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="font-bold uppercase text-[9px] tracking-wider">
                        {triggerResponse.success ? "HTTP 201 Created" : "HTTP 400 Bad Request"}
                      </span>
                      {triggerResponse.success && (
                        <button
                          onClick={() => onSelectExecution(triggerResponse.data.executionId)}
                          className="bg-brand-green text-zinc-950 font-bold px-2 py-0.5 rounded text-[10px] hover:bg-brand-green/80 flex items-center space-x-1 cursor-pointer transition-colors"
                        >
                          <Eye className="w-2.5 h-2.5" />
                          <span>View Simulation</span>
                        </button>
                      )}
                    </div>
                    <pre className="text-[10px]">{JSON.stringify(triggerResponse.error || triggerResponse.data, null, 2)}</pre>
                  </div>
                )}
              </div>
            )}

            {loadingExecs ? (
              <div className="flex items-center justify-center py-8 text-zinc-555 space-x-2">
                <Activity className="w-4 h-4 animate-spin text-brand-green" />
                <span className="text-xs">Loading execution logs...</span>
              </div>
            ) : executions.length > 0 ? (
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                {executions.map((exec) => {
                  const statusColors: Record<string, string> = {
                    running: "bg-brand-green/10 text-brand-green border-brand-green/20",
                    paused: "bg-amber-500/10 text-amber-500 border-amber-500/20",
                    completed: "bg-blue-500/10 text-blue-400 border-blue-500/20",
                    failed: "bg-red-500/10 text-red-400 border-red-500/20"
                  };
                  const isExpanded = expandedExecutionId === exec.id;

                  return (
                    <div key={exec.id} className="bg-zinc-950/40 border border-zinc-900 rounded-xl overflow-hidden">
                      <div
                        onClick={() => toggleExecutionExpansion(exec.id)}
                        className="p-3.5 hover:bg-zinc-950/80 transition-all cursor-pointer flex justify-between items-center group"
                      >
                        <div className="min-w-0 pr-3">
                          <div className="flex items-center space-x-2">
                            <span className="text-[11px] font-mono text-font-white font-semibold truncate block w-28 group-hover:text-brand-green transition-colors">
                              {exec.id.substring(0, 8)}...{exec.id.substring(exec.id.length - 4)}
                            </span>
                            <span className={`text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                              statusColors[exec.status] || "bg-zinc-900 text-zinc-400 border-zinc-800"
                            }`}>
                              {exec.status}
                            </span>
                            <span className={`text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                              exec.workflowId.endsWith("-deployed")
                                ? "bg-purple-950/40 text-purple-400 border-purple-900/30"
                                : "bg-zinc-900 text-zinc-555 border-zinc-850"
                            }`}>
                              {exec.workflowId.endsWith("-deployed") ? "⚡ Webhook/Prod" : "🛠️ Sim"}
                            </span>
                          </div>
                          <div className="flex items-center space-x-2 mt-1 text-[10px] text-zinc-555">
                            <Clock className="w-2.5 h-2.5" />
                            <span>{formatDate(exec.createdAt)}</span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectExecution(exec.id);
                            }}
                            className="p-1.5 hover:bg-zinc-900 rounded-lg text-zinc-400 group-hover:text-brand-green transition-colors"
                            title="View in Simulation"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <div className="p-1.5 hover:bg-zinc-900 rounded-lg text-zinc-400 group-hover:text-brand-green transition-colors">
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </div>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="border-t border-zinc-900 bg-zinc-950/60 p-4">
                          {loadingExecutionDetails ? (
                            <div className="flex items-center justify-center py-4 text-zinc-555 space-x-2">
                              <Activity className="w-4 h-4 animate-spin text-brand-green" />
                              <span className="text-xs">Loading details...</span>
                            </div>
                          ) : expandedExecutionDetails ? (
                            <div className="space-y-4">
                              {/* Node Statuses */}
                              <div>
                                <h4 className="text-xs font-bold text-font-white mb-2 flex items-center space-x-2">
                                  <Layers className="w-3.5 h-3.5 text-brand-green" />
                                  <span>Node Statuses</span>
                                </h4>
                                <div className="space-y-1.5">
                                  {Object.entries(expandedExecutionDetails.nodeStatuses || {}).map(([nodeId, status]: [string, any]) => {
                                    const node = workflow.nodes?.find((n: any) => n.id === nodeId);
                                    const statusColor = status === "completed" ? "text-brand-green" :
                                                      status === "failed" ? "text-red-400" :
                                                      status === "running" ? "text-amber-400" :
                                                      status === "awaiting_approval" ? "text-purple-400" :
                                                      "text-zinc-400";
                                    return (
                                      <div key={nodeId} className="flex justify-between items-center text-[10px] bg-zinc-900/50 p-2 rounded">
                                        <span className="text-zinc-300">{node?.label || nodeId}</span>
                                        <span className={`font-semibold ${statusColor}`}>{status}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* State Data */}
                              <div>
                                <h4 className="text-xs font-bold text-font-white mb-2 flex items-center space-x-2">
                                  <Database className="w-3.5 h-3.5 text-brand-green" />
                                  <span>State Data</span>
                                </h4>
                                <div className="bg-zinc-900/50 p-3 rounded-lg max-h-[200px] overflow-y-auto">
                                  <pre className="text-[9px] font-mono text-zinc-300 whitespace-pre-wrap">
                                    {JSON.stringify(expandedExecutionDetails.state || {}, null, 2)}
                                  </pre>
                                </div>
                              </div>

                              {/* Audit Logs */}
                              <div>
                                <h4 className="text-xs font-bold text-font-white mb-2 flex items-center space-x-2">
                                  <FileText className="w-3.5 h-3.5 text-brand-green" />
                                  <span>Activity Log ({expandedAuditLogs.length})</span>
                                </h4>
                                <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
                                  {expandedAuditLogs.slice(-10).reverse().map((log: any, idx: number) => (
                                    <div key={idx} className="bg-zinc-900/50 p-2 rounded text-[9px]">
                                      <div className="flex justify-between items-center mb-1">
                                        <span className="font-semibold text-zinc-300">{log.action}</span>
                                        <span className="text-zinc-555">{formatDate(log.timestamp)}</span>
                                      </div>
                                      {log.data && (
                                        <pre className="text-[8px] text-zinc-400 mt-1 overflow-x-auto">
                                          {JSON.stringify(log.data, null, 2)}
                                        </pre>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="text-center py-4 text-zinc-555 text-xs">
                              Failed to load execution details
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8 text-zinc-555 border border-zinc-900 border-dashed rounded-xl">
                <Clock className="w-8 h-8 mx-auto mb-2 text-zinc-666" />
                <p className="text-xs">No executions recorded yet.</p>
                <p className="text-[10px] text-zinc-666 mt-1 leading-normal">
                  Fire the Webhook trigger above to spin up a live workflow instance.
                </p>
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
