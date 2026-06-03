import React, { useState, useEffect } from "react";
import { X, Save, Edit3, Settings } from "lucide-react";

interface NodePropertiesPanelProps {
  selectedNode: any;
  nodeDefinitions: any[];
  onUpdateNode: (nodeId: string, updatedData: any) => void;
  onDeleteNode: (nodeId: string) => void;
  onClose: () => void;
  allStateKeys: string[];
  humans: any[];
  skills: any[];
  nodes: any[];
  edges: any[];
}

export const NodePropertiesPanel: React.FC<NodePropertiesPanelProps> = ({
  selectedNode,
  nodeDefinitions,
  onUpdateNode,
  onDeleteNode,
  onClose,
  allStateKeys: _allStateKeys,
  humans = [],
  skills = [],
  nodes = [],
  edges = [],
}) => {
  const [nodeName, setNodeName] = useState("");
  const [inputMappings, setInputMappings] = useState<Record<string, string>>({});
  const [outputMappings, setOutputMappings] = useState<Record<string, string>>({});
  const [isStartNode, setIsStartNode] = useState(false);
  const [isEndNode, setIsEndNode] = useState(false);
  const [assignedUser, setAssignedUser] = useState("");
  const [joinType, setJoinType] = useState<"AND" | "OR" | "XOR">("AND");
  const [outputMergeStrategies, setOutputMergeStrategies] = useState<Record<string, "overwrite" | "append" | "merge" | "array">>({});
  const [triggerId, setTriggerId] = useState("");
  const [triggerParams, setTriggerParams] = useState<Array<{ id: string; name: string; type: string; required: boolean }>>([]);
  const [triggerOnVarianceOnly, setTriggerOnVarianceOnly] = useState(false);

  const nodeDef = nodeDefinitions.find((def) => def.id === selectedNode?.data?.nodeDefinitionId);

  const incomingEdges = edges.filter((e: any) => e.target === selectedNode?.id);
  const incomingEdgesCount = incomingEdges.length;
  const isJoinNode = incomingEdgesCount > 1;

  useEffect(() => {
    if (selectedNode) {
      setNodeName(selectedNode.data.label || selectedNode.data.name || "");
      setInputMappings(selectedNode.data.inputMappings || {});
      setOutputMappings(selectedNode.data.outputMappings || {});
      setIsStartNode(selectedNode.data.isStartNode || false);
      setIsEndNode(selectedNode.data.isEndNode || false);
      setAssignedUser(selectedNode.data.assignedUser || "");
      setJoinType(isJoinNode ? "AND" : (selectedNode.data.joinType || "AND"));
      setOutputMergeStrategies(selectedNode.data.outputMergeStrategies || {});
      setTriggerId(selectedNode.data.triggerId || "");
      setTriggerOnVarianceOnly(selectedNode.data.triggerOnVarianceOnly || false);
      // Convert object-based triggerParams to array-based if needed
      const params = selectedNode.data.triggerParams;
      if (Array.isArray(params)) {
        setTriggerParams(params);
      } else if (params && typeof params === 'object') {
        // Convert old object format to new array format
        const arrayParams = Object.entries(params).map(([name, config]: [string, any]) => ({
          id: `${name}-${Date.now()}`,
          name,
          type: config.type || 'string',
          required: config.required || false
        }));
        setTriggerParams(arrayParams);
      } else {
        setTriggerParams([]);
      }
    }
  }, [selectedNode, isJoinNode]);

  if (!selectedNode || !nodeDef) return null;

  // Find predecessor nodes connected to this node
  const predecessors = [];
  if (nodes && edges) {
    for (const edge of incomingEdges) {
      const predNode = nodes.find((n: any) => n.id === edge.source);
      if (predNode) {
        predecessors.push(predNode);
      }
    }
  }

  // Gather required verifier skills from self and predecessors
  const inferredVerifierSkills = new Set<string>();
  
  // 1. Check selected node's own implemented skills
  const selfSkills = selectedNode.data?.implementedSkills || nodeDef.implementedSkills || [];
  for (const skillId of selfSkills) {
    const skill = skills.find((s) => s.agent_skill_id === skillId);
    if (skill?.verificationRequirement?.requiredSkills) {
      skill.verificationRequirement.requiredSkills.forEach((hs: string) => inferredVerifierSkills.add(hs));
    }
  }

  // 2. Check predecessors' implemented skills
  for (const predNode of predecessors) {
    const predDef = nodeDefinitions.find((def) => def.id === predNode.data?.nodeDefinitionId);
    const predSkills = predNode.data?.implementedSkills || predDef?.implementedSkills || [];
    for (const skillId of predSkills) {
      const skill = skills.find((s) => s.agent_skill_id === skillId);
      if (skill?.verificationRequirement?.requiredSkills) {
        skill.verificationRequirement.requiredSkills.forEach((hs: string) => inferredVerifierSkills.add(hs));
      }
    }
  }
  
  const requiredSkillsArray = Array.from(inferredVerifierSkills);

  const handleSave = () => {
    // Convert array-based triggerParams back to object format for storage
    const triggerParamsObject = triggerParams.reduce((acc, param) => {
      acc[param.name] = { type: param.type, required: param.required };
      return acc;
    }, {} as Record<string, { type: string; required: boolean }>);

    onUpdateNode(selectedNode.id, {
      ...selectedNode.data,
      label: nodeName,
      inputMappings,
      outputMappings,
      outputMergeStrategies,
      joinType: isJoinNode ? "AND" : joinType,
      isStartNode,
      isEndNode,
      assignedUser,
      triggerId,
      triggerParams: triggerParamsObject,
      triggerOnVarianceOnly,
    });
  };

  const handleMappingChange = (type: "input" | "output", paramKey: string, stateKey: string) => {
    if (type === "input") {
      setInputMappings((prev) => ({ ...prev, [paramKey]: stateKey }));
    } else {
      setOutputMappings((prev) => ({ ...prev, [paramKey]: stateKey }));
    }
  };

  const getAncestorStateKeys = () => {
    if (!selectedNode || !nodes || !edges) return [];
    const ancestors = new Set<string>();
    const queue = edges.filter((e: any) => e.target === selectedNode.id).map((e: any) => e.source);
    while (queue.length > 0) {
      const currId = queue.shift()!;
      if (!ancestors.has(currId)) {
        ancestors.add(currId);
        const currPreds = edges.filter((e: any) => e.target === currId).map((e: any) => e.source);
        queue.push(...currPreds);
      }
    }
    const keys = new Set<string>();
    for (const ancestorId of ancestors) {
      const ancestorNode = nodes.find((n: any) => n.id === ancestorId);
      if (ancestorNode) {
        if (ancestorNode.data?.nodeDefinitionId === "NODE-TRIGGER") {
          const triggerParams = ancestorNode.data.triggerParams;
          if (triggerParams) {
            const paramNames = Array.isArray(triggerParams)
              ? triggerParams.map((p: any) => p.name)
              : Object.keys(triggerParams);
            paramNames.forEach((name) => {
              if (name && typeof name === "string" && name.trim()) {
                keys.add(name.trim());
                keys.add(`state.${name.trim()}`);
              }
            });
          }
        }
        if (ancestorNode.data?.outputMappings) {
          Object.values(ancestorNode.data.outputMappings).forEach((val: any) => {
            if (val && typeof val === "string" && val.trim()) {
              keys.add(val.trim());
            }
          });
        }
      }
    }
    return Array.from(keys);
  };

  const getExistingOutputStateKeys = () => {
    if (!nodes) return [];
    const keys = new Set<string>();
    nodes.forEach((n: any) => {
      if (n.data?.outputMappings) {
        Object.values(n.data.outputMappings).forEach((val: any) => {
          if (val && typeof val === "string" && val.trim()) {
            keys.add(val.trim());
          }
        });
      }
    });
    return Array.from(keys);
  };

  return (
    <aside className="w-80 bg-zinc-900 border-l border-zinc-800 flex flex-col h-full select-none shadow-2xl z-10">
      {/* Header */}
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
        <h3 className="text-sm font-heading font-semibold text-font-white tracking-wider uppercase flex items-center space-x-2">
          <Settings className="w-4 h-4 text-brand-green" />
          <span>Properties Panel</span>
        </h3>
        <button
          onClick={onClose}
          className="text-zinc-500 hover:text-font-white bg-zinc-950/60 p-1.5 rounded-lg border border-zinc-800 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5 custom-scrollbar">
        {/* Node Metadata Summary */}
        <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800/80">
          <span className="text-[9px] bg-brand-green/10 text-brand-green border border-brand-green/20 px-2 py-0.5 rounded uppercase font-mono tracking-wider block w-fit mb-2">
            {nodeDef.metadata.category} Node
          </span>
          <div className="font-heading text-xs font-semibold text-font-white">{nodeDef.name}</div>
          <div className="text-[10px] text-zinc-500 font-mono mt-1">ID: {selectedNode.id}</div>
          <p className="text-[10px] text-zinc-400 mt-2 leading-relaxed">
            {nodeDef.description}
          </p>
        </div>

        {/* Implemented Skills Section (Read-Only) */}
        {selfSkills && selfSkills.length > 0 && (
          <div className="space-y-2 bg-zinc-950 p-3 rounded-xl border border-zinc-800/80">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
              🛡️ Implemented Skills (Read-Only)
            </span>
            <div className="space-y-2">
              {selfSkills.map((skillId: string) => {
                const skill = skills.find((s: any) => s.agent_skill_id === skillId);
                return (
                  <div key={skillId} className="p-2 bg-zinc-900 border border-zinc-800/50 rounded-lg text-[10px] space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-mono text-zinc-300 font-bold">{skillId}</span>
                      {skill?.verificationRequirement && (
                        <span className={`text-[8px] px-1 py-0.2 rounded font-semibold border ${
                          skill.verificationRequirement.required 
                            ? "bg-red-950/40 text-red-450 border-red-900/30" 
                            : "bg-zinc-850/50 text-zinc-500 border-zinc-800"
                        }`}>
                          {skill.verificationRequirement.required ? "Compulsory" : "Optional"}
                        </span>
                      )}
                    </div>
                    {skill ? (
                      <>
                        <div className="text-zinc-200 font-semibold">{skill.name}</div>
                        <div className="text-zinc-450 text-[9.5px] leading-relaxed">{skill.description}</div>
                        {skill.verificationRequirement?.requiredSkills && skill.verificationRequirement.requiredSkills.length > 0 && (
                          <div className="pt-1 flex flex-col gap-0.5 border-t border-zinc-800/60 mt-1">
                            <span className="text-[8px] text-zinc-500 uppercase font-mono">Verifier requirements:</span>
                            <div className="flex flex-wrap gap-1">
                              {skill.verificationRequirement.requiredSkills.map((hs: string) => (
                                <span key={hs} className="text-[7.5px] px-1 bg-amber-950/40 text-amber-400 border border-amber-900/30 rounded font-mono">
                                  {hs}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-zinc-500 italic">Details not found in registry</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Custom Node Label */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
            Custom Node Label
          </label>
          <div className="relative">
            <Edit3 className="absolute left-3 top-2.5 w-4 h-4 text-zinc-650" />
            <input
              type="text"
              value={nodeName}
              onChange={(e) => setNodeName(e.target.value)}
              className="w-full bg-zinc-950 text-xs text-font-white border border-zinc-800 hover:border-zinc-700 focus:border-brand-green/70 rounded-lg pl-9 pr-3 py-2.5 focus:outline-none transition-all"
              placeholder="e.g. Credit Check L1"
            />
          </div>
        </div>

        {/* Node Type Flags (Start / End) */}
        <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800/80 space-y-3">
          <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
            📌 Workflow Role
          </div>
          <div className="flex items-center space-x-4">
            {nodeDef.id === "NODE-TRIGGER" && (
              <label className="flex items-center space-x-2 text-xs text-font-white cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isStartNode}
                  onChange={(e) => setIsStartNode(e.target.checked)}
                  className="w-4 h-4 rounded border-zinc-800 bg-zinc-900 text-brand-green focus:ring-0 focus:ring-offset-0"
                />
                <span>Start Node</span>
              </label>
            )}
            <label className="flex items-center space-x-2 text-xs text-font-white cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isEndNode}
                onChange={(e) => setIsEndNode(e.target.checked)}
                className="w-4 h-4 rounded border-zinc-800 bg-zinc-900 text-brand-green focus:ring-0 focus:ring-offset-0"
              />
              <span>End Node</span>
            </label>
          </div>
        </div>

        {/* Trigger ID Configuration (Only for NODE-TRIGGER) */}
        {nodeDef.id === "NODE-TRIGGER" && (
          <div className="space-y-1.5 bg-zinc-950 p-3 rounded-xl border border-zinc-800/80">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
              🔗 Trigger ID (Webhook Endpoint)
            </label>
            <input
              type="text"
              value={triggerId}
              onChange={(e) => setTriggerId(e.target.value)}
              className="w-full bg-zinc-950 text-xs text-font-white border border-zinc-800 hover:border-zinc-700 focus:border-brand-green/70 rounded-lg px-3 py-2.5 focus:outline-none transition-all font-mono"
              placeholder="e.g. loan-processing-trigger"
            />
            <p className="text-[8.5px] text-zinc-500 leading-tight">
              This ID will be used in the webhook URL: /api/v1/workflow-engine/triggers/{triggerId}
            </p>
          </div>
        )}

        {/* Trigger Input Parameters (Only for NODE-TRIGGER) */}
        {nodeDef.id === "NODE-TRIGGER" && (
          <div className="space-y-3 bg-zinc-950 p-3 rounded-xl border border-zinc-800/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                📥 Trigger Input Parameters
              </span>
              <button
                onClick={() => {
                  const newParam = {
                    id: `param-${Date.now()}`,
                    name: `param${triggerParams.length + 1}`,
                    type: "string",
                    required: false
                  };
                  setTriggerParams((prev) => [...prev, newParam]);
                }}
                className="text-[8.5px] bg-brand-green/10 text-brand-green border border-brand-green/20 px-2 py-1 rounded hover:bg-brand-green/20 transition-colors cursor-pointer"
              >
                + Add Parameter
              </button>
            </div>
            <div className="space-y-2">
              {triggerParams.map((param) => (
                <div key={param.id} className="flex items-center gap-1.5 bg-zinc-900 p-2 rounded-lg border border-zinc-800 flex-wrap">
                  <input
                    type="text"
                    value={param.name}
                    onChange={(e) => {
                      setTriggerParams((prev) =>
                        prev.map((p) =>
                          p.id === param.id ? { ...p, name: e.target.value } : p
                        )
                      );
                    }}
                    className="flex-1 min-w-[120px] bg-zinc-950 text-xs text-font-white border border-zinc-800 rounded px-2 py-1.5 focus:outline-none focus:border-brand-green/70 font-mono"
                    placeholder="parameterName"
                  />
                  <select
                    value={param.type}
                    onChange={(e) => {
                      setTriggerParams((prev) =>
                        prev.map((p) =>
                          p.id === param.id ? { ...p, type: e.target.value } : p
                        )
                      );
                    }}
                    className="bg-zinc-950 text-xs text-zinc-300 border border-zinc-800 rounded px-2 py-1.5 focus:outline-none focus:border-brand-green/70 min-w-[70px]"
                  >
                    <option value="string">string</option>
                    <option value="number">number</option>
                    <option value="boolean">boolean</option>
                    <option value="object">object</option>
                    <option value="array">array</option>
                  </select>
                  <label className="flex items-center space-x-1 text-[10px] text-zinc-400 cursor-pointer whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={param.required}
                      onChange={(e) => {
                        setTriggerParams((prev) =>
                          prev.map((p) =>
                            p.id === param.id ? { ...p, required: e.target.checked } : p
                          )
                        );
                      }}
                      className="w-3 h-3 rounded border-zinc-800 bg-zinc-900 text-brand-green focus:ring-0 flex-shrink-0"
                    />
                    <span>Req</span>
                  </label>
                  <button
                    onClick={() => {
                      setTriggerParams((prev) => prev.filter((p) => p.id !== param.id));
                    }}
                    className="text-zinc-500 hover:text-red-400 transition-colors cursor-pointer flex-shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
            <p className="text-[8.5px] text-zinc-500 leading-tight">
              These parameters define the webhook API input. They will be written to state as-is when the trigger is invoked.
            </p>
          </div>
        )}

        {/* Human Verifier Assignment (Only for Human Review nodes) */}
        {(nodeDef.executionMode === "human" || nodeDef.metadata?.category === "Human Review") && (
          <div className="space-y-3 bg-zinc-950 p-3 rounded-xl border border-zinc-800/80">
            <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
              👤 Assign Human Verifier
            </div>
            
            {/* Inferred required skills */}
            <div className="space-y-1">
              <span className="text-[8px] text-zinc-500 uppercase font-mono block">Inferred Required Skills:</span>
              {requiredSkillsArray.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {requiredSkillsArray.map((hs) => (
                    <span key={hs} className="text-[8.5px] px-1.5 py-0.5 bg-amber-950/45 text-amber-400 border border-amber-900/30 rounded font-mono">
                      {hs}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-[9px] text-zinc-500 italic block">No specific skills required</span>
              )}
            </div>

            {/* Selector */}
            <div className="space-y-1.5">
              <label className="text-[9.5px] font-bold text-zinc-450 uppercase block">Select Verifier:</label>
              <select
                value={assignedUser}
                onChange={(e) => setAssignedUser(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-805 hover:border-zinc-700 text-xs text-font-white rounded-lg p-2 focus:outline-none focus:border-brand-green/70 transition-colors"
              >
                <option value="">-- Unassigned --</option>
                {humans.map((h: any) => {
                  // Check if human matches all required skills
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

            {/* Optional Variance Trigger Toggle */}
            <div className="flex items-center space-x-2.5 pt-2 border-t border-zinc-900/60 mt-1">
              <input
                type="checkbox"
                id="triggerOnVarianceOnlyCheckbox"
                checked={triggerOnVarianceOnly}
                onChange={(e) => setTriggerOnVarianceOnly(e.target.checked)}
                className="w-4 h-4 rounded border-zinc-800 bg-zinc-900 text-brand-green focus:ring-0 focus:ring-offset-0 cursor-pointer"
              />
              <label htmlFor="triggerOnVarianceOnlyCheckbox" className="text-[10px] font-semibold text-zinc-350 select-none cursor-pointer leading-tight">
                Trigger only if previous node has variance
              </label>
            </div>
          </div>
        )}

        {/* Parallelism & Join Settings */}
        {nodeDef.id !== "NODE-TRIGGER" && (
          <div className="space-y-3 bg-zinc-950 p-3 rounded-xl border border-zinc-800/80">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
              🔀 Parallelism & Join Settings
            </span>
            <div className="space-y-1.5">
              <label className="text-[9.5px] font-bold text-zinc-450 uppercase block">Join Type:</label>
              {isJoinNode ? (
                <div className="space-y-1">
                  <select
                    disabled
                    value="AND"
                    className="w-full bg-zinc-900 border border-zinc-800 text-xs text-zinc-500 rounded-lg p-2 cursor-not-allowed opacity-70 font-medium"
                  >
                    <option value="AND">AND (Wait for all predecessors)</option>
                  </select>
                  <p className="text-[8.5px] text-amber-500 font-sans leading-tight">
                    ⚠️ Locked to AND (Barrier) because multiple parallel flows reach this common node.
                  </p>
                </div>
              ) : (
                <select
                  value={joinType}
                  onChange={(e) => setJoinType(e.target.value as any)}
                  className="w-full bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-xs text-font-white rounded-lg p-2 focus:outline-none focus:border-brand-green/70 transition-colors"
                >
                  <option value="AND">AND (Wait for all predecessors)</option>
                  <option value="OR">OR (Trigger on any predecessor)</option>
                  <option value="XOR">XOR (Trigger first, cancel others)</option>
                </select>
              )}
            </div>
          </div>
        )}

        {/* Input Parameters Mappings */}
        {nodeDef.id !== "NODE-TRIGGER" && (
          <div className="space-y-3">
            <div className="border-b border-zinc-850 pb-1 flex items-center justify-between">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                📥 Input Parameter Bindings
              </span>
              <span className="text-[9px] text-zinc-500 font-sans">Reads from database</span>
            </div>

            {Object.entries(nodeDef.inputSchema?.properties || {}).map(([paramName, schemaVal]: [string, any]) => {
              const isRequired = nodeDef.inputSchema?.required?.includes(paramName);
              const value = inputMappings[paramName] || "";

              return (
                <div key={paramName} className="space-y-1 relative">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-zinc-300 font-medium">
                      {paramName} {isRequired && <span className="text-red-500">*</span>}
                    </span>
                    <span className="text-[9px] text-zinc-500 font-mono capitalize">
                      {schemaVal.type}
                    </span>
                  </div>
                  <SearchableStateKeySelect
                    type="input"
                    value={value}
                    options={getAncestorStateKeys()}
                    onChange={(val) => handleMappingChange("input", paramName, val)}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* Output Parameters Mappings */}
        {nodeDef.id !== "NODE-TRIGGER" && (
          <div className="space-y-3">
            <div className="border-b border-zinc-850 pb-1 flex items-center justify-between">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                📤 Output Parameter Bindings
              </span>
              <span className="text-[9px] text-zinc-500 font-sans">Writes to database</span>
            </div>

            {Object.entries(nodeDef.outputSchema?.properties || {}).map(([paramName, schemaVal]: [string, any]) => {
              const isRequired = nodeDef.outputSchema?.required?.includes(paramName);
              const value = outputMappings[paramName] || "";
              const strategy = outputMergeStrategies[paramName] || "overwrite";

              return (
                <div key={paramName} className="space-y-2 relative border border-zinc-850/30 p-2.5 rounded-lg bg-zinc-950/40">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-zinc-300 font-semibold">
                      {paramName} {isRequired && <span className="text-red-500">*</span>}
                    </span>
                    <span className="text-[9px] text-zinc-500 font-mono capitalize">
                      {schemaVal.type}
                    </span>
                  </div>
                  <SearchableStateKeySelect
                    type="output"
                    value={value}
                    options={getExistingOutputStateKeys()}
                    onChange={(val) => handleMappingChange("output", paramName, val)}
                  />

                  <div className="flex items-center space-x-2 text-[10px]">
                    <span className="text-zinc-500 font-sans">Merge Strategy:</span>
                    <select
                      value={strategy}
                      onChange={(e) => {
                        const newStrat = e.target.value;
                        setOutputMergeStrategies((prev) => ({ ...prev, [paramName]: newStrat as any }));
                      }}
                      className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 rounded px-1.5 py-0.5 focus:outline-none focus:border-brand-green/70 transition-colors"
                    >
                      <option value="overwrite">Overwrite</option>
                      <option value="append">Append</option>
                      <option value="merge">Merge</option>
                      <option value="array">Array</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Save & Delete Button Footer */}
      <div className="p-4 border-t border-zinc-800 bg-zinc-950/20 flex flex-col space-y-2">
        <button
          onClick={handleSave}
          className="w-full bg-brand-green hover:bg-brand-green/90 text-font-black font-semibold py-2.5 rounded-lg text-sm flex items-center justify-center space-x-2 transition-all shadow-md shadow-brand-green/10 hover:shadow-brand-green/20 cursor-pointer"
        >
          <Save className="w-4 h-4 text-font-black" />
          <span>Apply Changes</span>
        </button>
        <button
          onClick={() => onDeleteNode(selectedNode.id)}
          className="w-full bg-red-950/40 hover:bg-red-900/60 text-red-400 font-semibold py-2 rounded-lg text-xs flex items-center justify-center space-x-2 transition-all border border-red-900/30 hover:border-red-500/50 cursor-pointer animate-pulse"
        >
          <X className="w-3.5 h-3.5" />
          <span>Delete Node</span>
        </button>
      </div>
    </aside>
  );
};

interface SearchableStateKeySelectProps {
  type: "input" | "output";
  value: string;
  options: string[];
  onChange: (val: string) => void;
}

const SearchableStateKeySelect: React.FC<SearchableStateKeySelectProps> = ({
  type,
  value,
  options,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!isOpen) {
      setSearch(value);
    }
  }, [value, isOpen]);

  const filteredOptions = options.filter((opt) =>
    opt.toLowerCase().includes(search.toLowerCase())
  );

  const canCreateNew =
    type === "output" &&
    search.trim() !== "" &&
    !options.includes(search.trim());

  return (
    <div className="relative">
      <div className="flex bg-zinc-950 border border-zinc-800 hover:border-zinc-700 focus-within:border-brand-green/70 rounded-lg overflow-hidden transition-all">
        <input
          type="text"
          value={search}
          onFocus={() => setIsOpen(true)}
          onBlur={() => {
            setTimeout(() => {
              setIsOpen(false);
              if (type === "input") {
                if (!options.includes(search)) {
                  setSearch(value);
                }
              } else {
                if (search.trim() !== "") {
                  onChange(search.trim());
                }
              }
            }, 200);
          }}
          onChange={(e) => {
            setSearch(e.target.value);
            if (type === "output") {
              onChange(e.target.value);
            }
          }}
          className="w-full bg-transparent text-xs text-font-white px-3 py-2 focus:outline-none font-mono"
          placeholder={type === "input" ? "Select predecessor key..." : "Select or type new key..."}
        />
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            setIsOpen(!isOpen);
          }}
          className="px-2.5 text-zinc-500 hover:text-zinc-300 border-l border-zinc-850 bg-zinc-900/40 text-xs focus:outline-none transition-colors"
        >
          {isOpen ? "▲" : "▼"}
        </button>
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1 bg-zinc-950 border border-zinc-800 rounded-lg shadow-2xl max-h-48 overflow-y-auto z-50 py-1 font-mono text-xs custom-scrollbar">
          {filteredOptions.map((opt) => (
            <button
              key={opt}
              type="button"
              onMouseDown={() => {
                onChange(opt);
                setSearch(opt);
                setIsOpen(false);
              }}
              className={`w-full text-left px-3 py-2 hover:bg-zinc-800 hover:text-brand-green text-zinc-300 block transition-colors border-b border-zinc-900/50 last:border-b-0 ${
                opt === value ? "text-brand-green bg-zinc-900/20 font-semibold" : ""
              }`}
            >
              {opt}
            </button>
          ))}

          {filteredOptions.length === 0 && !canCreateNew && (
            <div className="px-3 py-2 text-zinc-500 italic text-[11px]">
              No keys available
            </div>
          )}

          {canCreateNew && (
            <button
              type="button"
              onMouseDown={() => {
                onChange(search.trim());
                setIsOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 bg-brand-green/10 text-brand-green hover:bg-brand-green/20 block font-semibold transition-colors border-t border-zinc-900/50"
            >
              + Create "{search.trim()}"
            </button>
          )}
        </div>
      )}
    </div>
  );
};
