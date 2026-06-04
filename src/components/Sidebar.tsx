import React, { useState } from "react";
import { Search, Zap, Activity, Brain, Shield, UserCheck, Layers, Info } from "lucide-react";

interface NodeDefinition {
  id: string;
  name: string;
  description: string;
  implementedSkills: string[];
  inputSchema: any;
  outputSchema: any;
  executionMode: string;
  metadata: {
    category: string;
    author?: string;
    tags?: string[];
    icon?: string;
  };
}

interface SidebarProps {
  nodeDefinitions: NodeDefinition[];
  skills: any[];
}

// ── Design tokens (inline – no Tailwind dependency) ──────────────────────────
const t = {
  bgElev: "#1c1c1c",
  bgSunken: "#111111",
  bgCardHover: "#262626",
  border: "rgba(255,255,255,0.06)",
  borderStrong: "rgba(255,255,255,0.12)",
  textFaint: "#686868",
  textDim: "#9b9b9b",
  text: "#ececec",
  // category palettes [bg, text]
  green: ["rgba(121,189,3,0.14)", "#92dd0d"] as [string, string],
  blue: ["rgba(86,166,255,0.14)", "#56A6FF"] as [string, string],
  amber: ["rgba(245,166,35,0.14)", "#F5A623"] as [string, string],
  violet: ["rgba(185,138,255,0.14)", "#B98AFF"] as [string, string],
  coral: ["rgba(255,111,97,0.14)", "#FF6F61"] as [string, string],
  neutral: ["rgba(255,255,255,0.06)", "#9b9b9b"] as [string, string],
};

function getCategoryPalette(category: string): [string, string] {
  switch (category) {
    case "NODE-TRIGGER":
    case "Trigger":
      return t.green;
    case "Banking":
    case "Work Nodes":
    case "AI":
      return category === "AI" ? t.violet : t.blue;
    case "Compliance":
    case "Human Review":
      return t.amber;
    case "Decision":
      return t.violet;
    case "Exit":
      return t.coral;
    default:
      return t.neutral;
  }
}

function getCategoryIcon(category: string) {
  switch (category) {
    case "NODE-TRIGGER":
    case "Trigger":
      return Zap;
    case "Banking":
    case "Work Nodes":
      return Activity;
    case "AI":
      return Brain;
    case "Compliance":
      return Shield;
    case "Human Review":
      return UserCheck;
    default:
      return Layers;
  }
}

// ── Tooltip ───────────────────────────────────────────────────────────────────
interface TooltipProps {
  node: NodeDefinition;
  skills: any[];
}

const NodeTooltip: React.FC<TooltipProps> = ({ node, skills: allSkills }) => {
  const inputKeys = Object.keys(node.inputSchema?.properties || {});
  const outputKeys = Object.keys(node.outputSchema?.properties || {});
  const skillCount = node.implementedSkills?.length ?? 0;

  const kvRow = (label: string, value: string) => (
    <div key={label} style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: 3 }}>
      <span
        style={{
          fontFamily: "var(--font-mono, ui-monospace, monospace)",
          fontSize: 11,
          color: t.textFaint,
          minWidth: 34,
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontFamily: "var(--font-mono, ui-monospace, monospace)",
          fontSize: 11,
          color: t.textDim,
        }}
      >
        {value}
      </span>
    </div>
  );

  return (
    <div
      style={{
        position: "absolute",
        left: "calc(100% + 10px)",
        top: "50%",
        transform: "translateY(-50%)",
        zIndex: 50,
        width: 230,
        background: t.bgSunken,
        border: `1px solid ${t.borderStrong}`,
        borderRadius: 10,
        padding: 12,
        boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
        pointerEvents: "none",
      }}
    >
      <div style={{ fontWeight: 600, fontSize: 13, color: t.text, marginBottom: 6 }}>
        {node.name}
      </div>
      <div style={{ fontSize: 12, color: t.textDim, lineHeight: 1.45, marginBottom: 8 }}>
        {node.description}
      </div>
      {kvRow("In", inputKeys.length > 0 ? inputKeys.slice(0, 3).join(", ") : "—")}
      {kvRow("Out", outputKeys.length > 0 ? outputKeys.slice(0, 3).join(", ") : "—")}
      {kvRow("Skills", String(skillCount))}
      {kvRow("Mode", node.executionMode || "—")}
    </div>
  );
};

// ── Sidebar ───────────────────────────────────────────────────────────────────
export const Sidebar: React.FC<SidebarProps> = ({ nodeDefinitions, skills }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [inputFocused, setInputFocused] = useState(false);

  const categories = Array.from(
    new Set(nodeDefinitions.map((d) => d.metadata.category || "General"))
  );

  const onDragStart = (event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData("application/reactflow", nodeType);
    event.dataTransfer.effectAllowed = "move";
  };

  const filteredNodes = nodeDefinitions.filter(
    (node) =>
      node.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      node.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <aside
      style={{
        width: 248,
        minWidth: 248,
        background: "#1c1c1c",
        borderRight: `1px solid ${t.border}`,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "hidden",
        userSelect: "none",
      }}
    >
      {/* ── Top section ── */}
      <div style={{ padding: "14px 14px 10px" }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: t.textFaint,
            marginBottom: 10,
          }}
        >
          Nodes Catalog
        </div>

        {/* Search */}
        <div style={{ position: "relative" }}>
          <Search
            size={16}
            style={{
              position: "absolute",
              left: 10,
              top: "50%",
              transform: "translateY(-50%)",
              color: t.textFaint,
              pointerEvents: "none",
            }}
          />
          <input
            type="text"
            placeholder="Search nodes…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
            style={{
              width: "100%",
              boxSizing: "border-box",
              background: "var(--bg-input, #141414)",
              border: `1px solid ${inputFocused ? "rgba(121,189,3,0.5)" : t.border}`,
              borderRadius: 6,
              padding: "7px 10px 7px 32px",
              fontSize: 12.5,
              color: t.text,
              outline: "none",
              transition: "border-color 0.15s",
            }}
          />
        </div>
      </div>

      {/* ── Scrollable body ── */}
      <div
        style={{
          flex: 1,
          padding: "0 10px 16px",
          overflowY: "auto",
        }}
      >
        {categories.map((category) => {
          const categoryNodes = filteredNodes.filter(
            (n) => (n.metadata.category || "General") === category
          );
          if (categoryNodes.length === 0) return null;

          const [chipBg, chipColor] = getCategoryPalette(category);
          const IconComp = getCategoryIcon(category);

          return (
            <div key={category}>
              {/* Group header */}
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  letterSpacing: "0.05em",
                  textTransform: "uppercase",
                  color: t.textFaint,
                  padding: "8px 4px 6px",
                }}
              >
                {category}
              </div>

              {/* Items */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {categoryNodes.map((node) => {
                  const isHovered = hoveredNodeId === node.id;
                  return (
                    <div
                      key={node.id}
                      draggable
                      onDragStart={(e) => onDragStart(e, node.id)}
                      onMouseEnter={() => setHoveredNodeId(node.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                      style={{
                        position: "relative",
                        display: "flex",
                        alignItems: "center",
                        gap: 9,
                        padding: "8px 9px",
                        borderRadius: 6,
                        cursor: "grab",
                        background: isHovered ? t.bgCardHover : "transparent",
                        transition: "background 0.12s",
                      }}
                    >
                      {/* NodeChip */}
                      <div
                        style={{
                          width: 28,
                          height: 28,
                          minWidth: 28,
                          borderRadius: 7,
                          background: chipBg,
                          color: chipColor,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <IconComp size={15} />
                      </div>

                      {/* Name */}
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 500,
                          color: t.text,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {node.name}
                      </span>

                      {/* Tooltip (sibling, absolute, pointer-events none) */}
                      {isHovered && (
                        <NodeTooltip node={node} skills={skills} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Footer ── */}
      <div
        style={{
          padding: "10px 14px",
          borderTop: `1px solid ${t.border}`,
          fontSize: 11,
          color: t.textFaint,
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        <Info size={13} style={{ flexShrink: 0 }} />
        Drag onto canvas, or double-click to add
      </div>
    </aside>
  );
};
