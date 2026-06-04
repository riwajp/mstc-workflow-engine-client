import React, { useState, useEffect } from "react";
import {
  Trash2,
  Save,
  Landmark,
  Sparkles,
  ShieldCheck,
  UserCheck,
  Zap,
  Box,
  ChevronDown,
  X,
} from "lucide-react";

// ─── Design tokens (inline style objects) ──────────────────────────────────────
const tokens = {
  bg: "#161616",
  bgSunken: "#111111",
  bgElev: "#1c1c1c",
  bgCard: "#1f1f1f",
  bgCardHover: "#262626",
  bgInput: "#181818",
  border: "rgba(255,255,255,0.06)",
  borderStrong: "rgba(255,255,255,0.12)",
  borderFaint: "rgba(255,255,255,0.035)",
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
  fontMono: "ui-monospace, monospace",
  rSm: "6px",
  rMd: "10px",
  rLg: "14px",
  rXl: "20px",
};

// ─── Category → color mapping ──────────────────────────────────────────────────
function getCategoryColors(category: string) {
  switch (category) {
    case "Banking":
      return { bg: tokens.blueDim, color: tokens.blue, bright: tokens.blue };
    case "AI":
      return { bg: tokens.violetDim, color: tokens.violet, bright: tokens.violet };
    case "Compliance":
    case "Human Review":
      return { bg: tokens.amberDim, color: tokens.amber, bright: tokens.amber };
    case "Trigger":
      return { bg: tokens.greenDim, color: tokens.green, bright: tokens.greenBright };
    default:
      return { bg: tokens.blueDim, color: tokens.blue, bright: tokens.blue };
  }
}

function getCategoryIcon(category: string) {
  switch (category) {
    case "Banking":
      return <Landmark size={20} />;
    case "AI":
      return <Sparkles size={20} />;
    case "Compliance":
      return <ShieldCheck size={20} />;
    case "Human Review":
      return <UserCheck size={20} />;
    case "Trigger":
      return <Zap size={20} />;
    default:
      return <Box size={20} />;
  }
}

// ─── Shared sub-components ─────────────────────────────────────────────────────
const sectionStyle: React.CSSProperties = {
  borderBottom: `1px solid ${tokens.border}`,
  padding: "16px 18px",
};

const sectionHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: 12,
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: "0.05em",
  textTransform: "uppercase",
  color: tokens.textFaint,
};

const fieldLabelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: "0.04em",
  textTransform: "uppercase",
  color: tokens.textFaint,
  marginBottom: 7,
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  background: tokens.bgInput,
  border: `1px solid ${tokens.border}`,
  borderRadius: tokens.rSm,
  padding: "9px 11px",
  fontSize: 13,
  color: tokens.text,
  outline: "none",
  boxSizing: "border-box",
  fontFamily: "inherit",
};

const monoInputStyle: React.CSSProperties = {
  ...inputStyle,
  fontFamily: tokens.fontMono,
  fontSize: 12.5,
};

// ─── Interfaces ────────────────────────────────────────────────────────────────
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

// ─── Main component ────────────────────────────────────────────────────────────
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
  const [outputMergeStrategies, setOutputMergeStrategies] = useState<
    Record<string, "overwrite" | "append" | "merge" | "array">
  >({});
  const [triggerId, setTriggerId] = useState("");
  const [triggerParams, setTriggerParams] = useState<
    Array<{ id: string; name: string; type: string; required: boolean }>
  >([]);
  const [triggerOnVarianceOnly, setTriggerOnVarianceOnly] = useState(false);
  const [trashHover, setTrashHover] = useState(false);

  const nodeDef = nodeDefinitions.find(
    (def) => def.id === selectedNode?.data?.nodeDefinitionId
  );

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
      setJoinType(isJoinNode ? "AND" : selectedNode.data.joinType || "AND");
      setOutputMergeStrategies(selectedNode.data.outputMergeStrategies || {});
      setTriggerId(selectedNode.data.triggerId || "");
      setTriggerOnVarianceOnly(selectedNode.data.triggerOnVarianceOnly || false);

      const params = selectedNode.data.triggerParams;
      if (Array.isArray(params)) {
        setTriggerParams(params);
      } else if (params && typeof params === "object") {
        const arrayParams = Object.entries(params).map(
          ([name, config]: [string, any]) => ({
            id: `${name}-${Date.now()}`,
            name,
            type: config.type || "string",
            required: config.required || false,
          })
        );
        setTriggerParams(arrayParams);
      } else {
        setTriggerParams([]);
      }
    }
  }, [selectedNode, isJoinNode]);

  if (!selectedNode || !nodeDef) return null;

  // ── Predecessor logic ──────────────────────────────────────────────────────
  const predecessors: any[] = [];
  if (nodes && edges) {
    for (const edge of incomingEdges) {
      const predNode = nodes.find((n: any) => n.id === edge.source);
      if (predNode) predecessors.push(predNode);
    }
  }

  const inferredVerifierSkills = new Set<string>();
  const selfSkills =
    selectedNode.data?.implementedSkills || nodeDef.implementedSkills || [];
  for (const skillId of selfSkills) {
    const skill = skills.find((s) => s.agent_skill_id === skillId);
    if (skill?.verificationRequirement?.requiredSkills) {
      skill.verificationRequirement.requiredSkills.forEach((hs: string) =>
        inferredVerifierSkills.add(hs)
      );
    }
  }
  for (const predNode of predecessors) {
    const predDef = nodeDefinitions.find(
      (def) => def.id === predNode.data?.nodeDefinitionId
    );
    const predSkills =
      predNode.data?.implementedSkills || predDef?.implementedSkills || [];
    for (const skillId of predSkills) {
      const skill = skills.find((s) => s.agent_skill_id === skillId);
      if (skill?.verificationRequirement?.requiredSkills) {
        skill.verificationRequirement.requiredSkills.forEach((hs: string) =>
          inferredVerifierSkills.add(hs)
        );
      }
    }
  }
  const requiredSkillsArray = Array.from(inferredVerifierSkills);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleSave = () => {
    const triggerParamsObject = triggerParams.reduce(
      (acc, param) => {
        acc[param.name] = { type: param.type, required: param.required };
        return acc;
      },
      {} as Record<string, { type: string; required: boolean }>
    );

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

  const handleMappingChange = (
    type: "input" | "output",
    paramKey: string,
    stateKey: string
  ) => {
    if (type === "input") {
      setInputMappings((prev) => ({ ...prev, [paramKey]: stateKey }));
    } else {
      setOutputMappings((prev) => ({ ...prev, [paramKey]: stateKey }));
    }
  };

  const getAncestorStateKeys = () => {
    if (!selectedNode || !nodes || !edges) return [];
    const ancestors = new Set<string>();
    const queue = edges
      .filter((e: any) => e.target === selectedNode.id)
      .map((e: any) => e.source);
    while (queue.length > 0) {
      const currId = queue.shift()!;
      if (!ancestors.has(currId)) {
        ancestors.add(currId);
        const currPreds = edges
          .filter((e: any) => e.target === currId)
          .map((e: any) => e.source);
        queue.push(...currPreds);
      }
    }
    const keys = new Set<string>();
    for (const ancestorId of ancestors) {
      const ancestorNode = nodes.find((n: any) => n.id === ancestorId);
      if (ancestorNode) {
        if (ancestorNode.data?.nodeDefinitionId === "NODE-TRIGGER") {
          const tp = ancestorNode.data.triggerParams;
          if (tp) {
            const paramNames = Array.isArray(tp)
              ? tp.map((p: any) => p.name)
              : Object.keys(tp);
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

  // ── Derived display values ─────────────────────────────────────────────────
  const category = nodeDef.metadata?.category || "";
  const catColors = getCategoryColors(category);
  const catIcon = getCategoryIcon(category);
  const isHumanReview =
    nodeDef.executionMode === "human" || category === "Human Review";
  const isTriggerNode = nodeDef.id === "NODE-TRIGGER";

  const joinDescriptions: Record<string, string> = {
    AND: "Wait for all incoming branches before proceeding.",
    OR: "Proceed as soon as any one incoming branch completes.",
    XOR: "Proceed on first completion, cancel remaining branches.",
  };

  // ── JSX ────────────────────────────────────────────────────────────────────
  return (
    <aside
      style={{
        width: 320,
        background: tokens.bgElev,
        borderLeft: `1px solid ${tokens.border}`,
        height: "100%",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        userSelect: "none",
      }}
    >
      {/* ── Identity header ── */}
      <div
        style={{
          padding: "16px 18px",
          borderBottom: `1px solid ${tokens.border}`,
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
        }}
      >
        {/* NodeChip */}
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: catColors.bg,
            color: catColors.bright,
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
          }}
        >
          {catIcon}
        </div>

        {/* Labels */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: tokens.text,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {nodeDef.name}
          </div>
          <div
            style={{
              fontSize: 11,
              fontFamily: tokens.fontMono,
              color: catColors.bright,
              marginTop: 2,
            }}
          >
            {category}
          </div>
        </div>

        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          {/* Trash button */}
          <button
            onClick={() => onDeleteNode(selectedNode.id)}
            onMouseEnter={() => setTrashHover(true)}
            onMouseLeave={() => setTrashHover(false)}
            style={{
              width: 32,
              height: 32,
              borderRadius: tokens.rSm,
              background: trashHover ? tokens.coralDim : "transparent",
              border: `1px solid ${trashHover ? tokens.coral : tokens.border}`,
              color: trashHover ? tokens.coral : tokens.textFaint,
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
              transition: "all 0.15s",
              flexShrink: 0,
            }}
            title="Delete Node"
          >
            <Trash2 size={15} />
          </button>

          {/* Close button */}
          <button
            onClick={onClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: tokens.rSm,
              background: "transparent",
              border: `1px solid ${tokens.border}`,
              color: tokens.textFaint,
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
              transition: "all 0.15s",
              flexShrink: 0,
            }}
            title="Close Panel"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* ── Scrollable body ── */}
      <div style={{ flex: 1, overflowY: "auto" }}>

        {/* Section 1: Label & Configuration */}
        <div style={sectionStyle}>
          <div style={sectionHeaderStyle}>
            <span style={sectionTitleStyle}>Label &amp; Configuration</span>
          </div>

          <label style={fieldLabelStyle}>Node Label</label>
          <input
            type="text"
            value={nodeName}
            onChange={(e) => setNodeName(e.target.value)}
            placeholder="e.g. Credit Check L1"
            style={inputStyle}
            onFocus={(e) =>
              (e.currentTarget.style.border = `1px solid rgba(121,189,3,0.5)`)
            }
            onBlur={(e) =>
              (e.currentTarget.style.border = `1px solid ${tokens.border}`)
            }
          />

          {/* Start / End toggles */}
          {(isTriggerNode || true) && (
            <div style={{ marginTop: 14, display: "flex", gap: 18 }}>
              {isTriggerNode && (
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    fontSize: 12,
                    color: tokens.textDim,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isStartNode}
                    onChange={(e) => setIsStartNode(e.target.checked)}
                    style={{ accentColor: tokens.green, width: 14, height: 14 }}
                  />
                  Start Node
                </label>
              )}
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 7,
                  fontSize: 12,
                  color: tokens.textDim,
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={isEndNode}
                  onChange={(e) => setIsEndNode(e.target.checked)}
                  style={{ accentColor: tokens.green, width: 14, height: 14 }}
                />
                End Node
              </label>
            </div>
          )}
        </div>

        {/* Section 2: Join Strategy */}
        {isJoinNode && (
          <div style={sectionStyle}>
            <div style={sectionHeaderStyle}>
              <span style={sectionTitleStyle}>Join Strategy</span>
            </div>

            <div style={{ display: "flex", gap: 6 }}>
              {(["AND", "OR", "XOR"] as const).map((jt) => {
                const active = joinType === jt;
                return (
                  <button
                    key={jt}
                    onClick={() => !isJoinNode && setJoinType(jt)}
                    style={{
                      flex: 1,
                      padding: "9px 0",
                      borderRadius: tokens.rSm,
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: isJoinNode ? "not-allowed" : "pointer",
                      background: active ? tokens.greenDim : tokens.bgInput,
                      border: `1px solid ${active ? tokens.green : tokens.border}`,
                      color: active ? tokens.greenBright : tokens.textDim,
                      transition: "all 0.15s",
                    }}
                  >
                    {jt}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                fontSize: 11.5,
                color: tokens.textFaint,
                marginTop: 8,
              }}
            >
              {isJoinNode
                ? "Locked to AND — multiple parallel branches converge here."
                : joinDescriptions[joinType]}
            </div>
          </div>
        )}

        {/* Section 3: Input Parameter Bindings */}
        {!isTriggerNode &&
          Object.keys(nodeDef.inputSchema?.properties || {}).length > 0 && (
            <div style={sectionStyle}>
              <div style={sectionHeaderStyle}>
                <span style={sectionTitleStyle}>Input Parameter Bindings</span>
                <span style={{ fontSize: 10, color: tokens.textFaint }}>
                  reads from state
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {Object.entries(nodeDef.inputSchema?.properties || {}).map(
                  ([paramName, schemaVal]: [string, any]) => {
                    const isRequired =
                      nodeDef.inputSchema?.required?.includes(paramName);
                    const value = inputMappings[paramName] || "";
                    return (
                      <div key={paramName}>
                        <div
                          style={{
                            fontSize: 12,
                            fontFamily: tokens.fontMono,
                            color: tokens.textDim,
                            marginBottom: 5,
                            display: "flex",
                            justifyContent: "space-between",
                          }}
                        >
                          <span>
                            {paramName}
                            {isRequired && (
                              <span style={{ color: tokens.coral }}> *</span>
                            )}
                          </span>
                          <span
                            style={{
                              fontSize: 10,
                              color: tokens.textFaint,
                              fontFamily: tokens.fontMono,
                            }}
                          >
                            {schemaVal.type}
                          </span>
                        </div>
                        <SearchableStateKeySelect
                          type="input"
                          value={value}
                          options={getAncestorStateKeys()}
                          onChange={(val) =>
                            handleMappingChange("input", paramName, val)
                          }
                        />
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          )}

        {/* Section 4: Output Parameter Bindings */}
        {!isTriggerNode &&
          Object.keys(nodeDef.outputSchema?.properties || {}).length > 0 && (
            <div style={sectionStyle}>
              <div style={sectionHeaderStyle}>
                <span style={sectionTitleStyle}>Output Parameter Bindings</span>
                <span style={{ fontSize: 10, color: tokens.textFaint }}>
                  writes to state
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {Object.entries(nodeDef.outputSchema?.properties || {}).map(
                  ([paramName, schemaVal]: [string, any]) => {
                    const isRequired =
                      nodeDef.outputSchema?.required?.includes(paramName);
                    const value = outputMappings[paramName] || "";
                    const strategy = outputMergeStrategies[paramName] || "overwrite";

                    return (
                      <div key={paramName}>
                        {/* Header row */}
                        <div
                          style={{
                            fontSize: 12,
                            fontFamily: tokens.fontMono,
                            color: tokens.textDim,
                            marginBottom: 6,
                            display: "flex",
                            justifyContent: "space-between",
                          }}
                        >
                          <span>
                            {paramName}
                            {isRequired && (
                              <span style={{ color: tokens.coral }}> *</span>
                            )}
                          </span>
                          <span
                            style={{
                              fontSize: 10,
                              color: tokens.textFaint,
                              fontFamily: tokens.fontMono,
                            }}
                          >
                            {schemaVal.type}
                          </span>
                        </div>

                        {/* Two-column row: key input + merge select */}
                        <div style={{ display: "flex", gap: 6 }}>
                          {/* Key input */}
                          <div style={{ flex: 1 }}>
                            <div style={{ ...fieldLabelStyle, marginBottom: 4 }}>
                              key
                            </div>
                            <SearchableStateKeySelect
                              type="output"
                              value={value}
                              options={getExistingOutputStateKeys()}
                              onChange={(val) =>
                                handleMappingChange("output", paramName, val)
                              }
                            />
                          </div>

                          {/* Merge select */}
                          <div style={{ width: 108, flexShrink: 0 }}>
                            <div style={{ ...fieldLabelStyle, marginBottom: 4 }}>
                              merge
                            </div>
                            <div style={{ position: "relative" }}>
                              <select
                                value={strategy}
                                onChange={(e) =>
                                  setOutputMergeStrategies((prev) => ({
                                    ...prev,
                                    [paramName]: e.target.value as any,
                                  }))
                                }
                                style={{
                                  appearance: "none",
                                  width: "100%",
                                  background: tokens.bgInput,
                                  border: `1px solid ${tokens.border}`,
                                  borderRadius: tokens.rSm,
                                  padding: "9px 28px 9px 9px",
                                  fontSize: 12,
                                  color: tokens.text,
                                  outline: "none",
                                  cursor: "pointer",
                                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23686868' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
                                  backgroundRepeat: "no-repeat",
                                  backgroundPosition: "right 8px center",
                                }}
                              >
                                <option value="overwrite">Overwrite</option>
                                <option value="append">Append</option>
                                <option value="merge">Merge</option>
                                <option value="array">Array</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          )}

        {/* Section 5: Trigger Settings */}
        {isTriggerNode && (
          <div style={sectionStyle}>
            <div style={sectionHeaderStyle}>
              <span style={sectionTitleStyle}>Trigger Settings</span>
              <button
                onClick={() => {
                  const newParam = {
                    id: `param-${Date.now()}`,
                    name: `param${triggerParams.length + 1}`,
                    type: "string",
                    required: false,
                  };
                  setTriggerParams((prev) => [...prev, newParam]);
                }}
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: tokens.green,
                  background: tokens.greenDim,
                  border: `1px solid rgba(121,189,3,0.25)`,
                  borderRadius: tokens.rSm,
                  padding: "4px 10px",
                  cursor: "pointer",
                }}
              >
                + Add Param
              </button>
            </div>

            {/* Webhook slug */}
            <label style={fieldLabelStyle}>Webhook Slug</label>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                background: tokens.bgInput,
                border: `1px solid ${tokens.border}`,
                borderRadius: tokens.rSm,
                overflow: "hidden",
                marginBottom: 14,
              }}
            >
              <span
                style={{
                  padding: "9px 10px",
                  fontSize: 12,
                  fontFamily: tokens.fontMono,
                  color: tokens.textFaint,
                  borderRight: `1px solid ${tokens.border}`,
                  whiteSpace: "nowrap",
                  background: tokens.bgSunken,
                }}
              >
                /hooks/
              </span>
              <input
                type="text"
                value={triggerId}
                onChange={(e) => setTriggerId(e.target.value)}
                placeholder="loan-processing-trigger"
                style={{
                  flex: 1,
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  padding: "9px 11px",
                  fontSize: 12.5,
                  fontFamily: tokens.fontMono,
                  color: tokens.text,
                }}
              />
            </div>

            {/* Input schema param list */}
            {triggerParams.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {triggerParams.map((param) => (
                  <div
                    key={param.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      background: tokens.bgCard,
                      border: `1px solid ${tokens.border}`,
                      borderRadius: tokens.rSm,
                      padding: "8px 10px",
                      flexWrap: "wrap",
                    }}
                  >
                    <input
                      type="text"
                      value={param.name}
                      onChange={(e) =>
                        setTriggerParams((prev) =>
                          prev.map((p) =>
                            p.id === param.id
                              ? { ...p, name: e.target.value }
                              : p
                          )
                        )
                      }
                      style={{
                        ...monoInputStyle,
                        width: "auto",
                        flex: 1,
                        minWidth: 100,
                        padding: "6px 8px",
                        fontSize: 12,
                      }}
                      placeholder="paramName"
                    />
                    <select
                      value={param.type}
                      onChange={(e) =>
                        setTriggerParams((prev) =>
                          prev.map((p) =>
                            p.id === param.id
                              ? { ...p, type: e.target.value }
                              : p
                          )
                        )
                      }
                      style={{
                        appearance: "none",
                        background: tokens.bgInput,
                        border: `1px solid ${tokens.border}`,
                        borderRadius: tokens.rSm,
                        padding: "6px 24px 6px 8px",
                        fontSize: 12,
                        fontFamily: tokens.fontMono,
                        color: tokens.textDim,
                        outline: "none",
                        cursor: "pointer",
                        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%23686868' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
                        backgroundRepeat: "no-repeat",
                        backgroundPosition: "right 6px center",
                        minWidth: 70,
                      }}
                    >
                      <option value="string">string</option>
                      <option value="number">number</option>
                      <option value="boolean">boolean</option>
                      <option value="object">object</option>
                      <option value="array">array</option>
                    </select>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: 11,
                        color: tokens.textDim,
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={param.required}
                        onChange={(e) =>
                          setTriggerParams((prev) =>
                            prev.map((p) =>
                              p.id === param.id
                                ? { ...p, required: e.target.checked }
                                : p
                            )
                          )
                        }
                        style={{
                          accentColor: tokens.green,
                          width: 12,
                          height: 12,
                        }}
                      />
                      Req
                    </label>
                    <button
                      onClick={() =>
                        setTriggerParams((prev) =>
                          prev.filter((p) => p.id !== param.id)
                        )
                      }
                      style={{
                        color: tokens.textFaint,
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        display: "grid",
                        placeItems: "center",
                        padding: 2,
                        flexShrink: 0,
                      }}
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Section 6: Human Review Settings */}
        {isHumanReview && (
          <div style={sectionStyle}>
            <div style={sectionHeaderStyle}>
              <span style={sectionTitleStyle}>Human Review Settings</span>
            </div>

            {/* Assignee select */}
            <label style={fieldLabelStyle}>Assignee</label>
            <div style={{ position: "relative", marginBottom: 14 }}>
              <select
                value={assignedUser}
                onChange={(e) => setAssignedUser(e.target.value)}
                style={{
                  appearance: "none",
                  width: "100%",
                  background: tokens.bgInput,
                  border: `1px solid ${tokens.border}`,
                  borderRadius: tokens.rSm,
                  padding: "9px 28px 9px 11px",
                  fontSize: 13,
                  color: tokens.text,
                  outline: "none",
                  cursor: "pointer",
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23686868' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "right 10px center",
                }}
              >
                <option value="">-- Unassigned --</option>
                {humans.map((h: any) => {
                  const isQualified = requiredSkillsArray.every((reqSkill) =>
                    h.skills?.includes(reqSkill)
                  );
                  return (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.level || "L1"}){" "}
                      {isQualified ? "✓" : "⚠"}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Required credentials badges (amber) */}
            {requiredSkillsArray.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ ...fieldLabelStyle, marginBottom: 6 }}>
                  Required Skills
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                  {requiredSkillsArray.map((hs) => (
                    <span
                      key={hs}
                      style={{
                        fontSize: 11,
                        fontFamily: tokens.fontMono,
                        padding: "3px 8px",
                        background: tokens.amberDim,
                        color: tokens.amber,
                        border: `1px solid rgba(245,166,35,0.25)`,
                        borderRadius: tokens.rSm,
                      }}
                    >
                      {hs}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Implemented skills (gray badges) */}
            {selfSkills.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ ...fieldLabelStyle, marginBottom: 6 }}>
                  Implemented Skills
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                  {selfSkills.map((sid: string) => (
                    <span
                      key={sid}
                      style={{
                        fontSize: 11,
                        fontFamily: tokens.fontMono,
                        padding: "3px 8px",
                        background: "rgba(255,255,255,0.04)",
                        color: tokens.textDim,
                        border: `1px solid ${tokens.border}`,
                        borderRadius: tokens.rSm,
                      }}
                    >
                      {sid}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Bypass condition toggle */}
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                fontSize: 12,
                color: tokens.textDim,
                cursor: "pointer",
                paddingTop: 10,
                borderTop: `1px solid ${tokens.borderFaint}`,
              }}
            >
              <input
                type="checkbox"
                checked={triggerOnVarianceOnly}
                onChange={(e) => setTriggerOnVarianceOnly(e.target.checked)}
                style={{ accentColor: tokens.green, width: 14, height: 14 }}
              />
              Trigger only on variance from previous node
            </label>
          </div>
        )}
      </div>

      {/* ── Footer: Save ── */}
      <div
        style={{
          padding: "14px 18px",
          borderTop: `1px solid ${tokens.border}`,
          background: tokens.bgSunken,
        }}
      >
        <button
          onClick={handleSave}
          style={{
            width: "100%",
            background: tokens.green,
            color: "#0a0a0a",
            fontWeight: 700,
            fontSize: 13,
            padding: "10px 0",
            borderRadius: tokens.rSm,
            border: "none",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 7,
            transition: "opacity 0.15s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.88")}
          onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
        >
          <Save size={15} />
          Apply Changes
        </button>
      </div>
    </aside>
  );
};

// ─── SearchableStateKeySelect ──────────────────────────────────────────────────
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
    <div style={{ position: "relative" }}>
      <div
        style={{
          display: "flex",
          background: tokens.bgInput,
          border: `1px solid ${tokens.border}`,
          borderRadius: tokens.rSm,
          overflow: "hidden",
        }}
      >
        <input
          type="text"
          value={search}
          onFocus={() => setIsOpen(true)}
          onBlur={() => {
            setTimeout(() => {
              setIsOpen(false);
              if (type === "input") {
                if (!options.includes(search)) setSearch(value);
              } else {
                if (search.trim() !== "") onChange(search.trim());
              }
            }, 200);
          }}
          onChange={(e) => {
            setSearch(e.target.value);
            if (type === "output") onChange(e.target.value);
          }}
          placeholder={
            type === "input"
              ? "Select predecessor key..."
              : "Select or type new key..."
          }
          style={{
            flex: 1,
            background: "transparent",
            border: "none",
            outline: "none",
            padding: "8px 10px",
            fontSize: 12.5,
            fontFamily: tokens.fontMono,
            color: tokens.text,
          }}
        />
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            setIsOpen(!isOpen);
          }}
          style={{
            padding: "0 10px",
            background: "rgba(255,255,255,0.03)",
            borderLeft: `1px solid ${tokens.border}`,
            color: tokens.textFaint,
            border: "none",
            cursor: "pointer",
            display: "grid",
            placeItems: "center",
          }}
        >
          <ChevronDown
            size={12}
            style={{
              transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.15s",
            }}
          />
        </button>
      </div>

      {isOpen && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            marginTop: 4,
            background: tokens.bgCard,
            border: `1px solid ${tokens.borderStrong}`,
            borderRadius: tokens.rSm,
            boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
            maxHeight: 192,
            overflowY: "auto",
            zIndex: 50,
          }}
        >
          {filteredOptions.map((opt) => (
            <button
              key={opt}
              type="button"
              onMouseDown={() => {
                onChange(opt);
                setSearch(opt);
                setIsOpen(false);
              }}
              style={{
                width: "100%",
                textAlign: "left",
                padding: "8px 12px",
                fontSize: 12,
                fontFamily: tokens.fontMono,
                color: opt === value ? tokens.greenBright : tokens.textDim,
                background:
                  opt === value ? tokens.greenDim : "transparent",
                border: "none",
                borderBottom: `1px solid ${tokens.borderFaint}`,
                cursor: "pointer",
                display: "block",
              }}
            >
              {opt}
            </button>
          ))}

          {filteredOptions.length === 0 && !canCreateNew && (
            <div
              style={{
                padding: "10px 12px",
                fontSize: 11,
                color: tokens.textFaint,
                fontStyle: "italic",
              }}
            >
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
              style={{
                width: "100%",
                textAlign: "left",
                padding: "9px 12px",
                fontSize: 12,
                fontFamily: tokens.fontMono,
                color: tokens.greenBright,
                background: tokens.greenDim,
                border: "none",
                borderTop: `1px solid ${tokens.border}`,
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              + Create "{search.trim()}"
            </button>
          )}
        </div>
      )}
    </div>
  );
};
