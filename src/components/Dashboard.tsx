import React, { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Trash2,
  Play,
  GitFork,
  Cpu,
  Layers,
  Clock,
  X,
  AlertTriangle,
} from "lucide-react";
import api from "../api.js";

interface DashboardProps {
  workflows: any[];
  onSelectWorkflow: (id: string, mode: "design" | "execution" | "docs") => void;
  onDeleteWorkflow: (id: string) => void;
  onCreateWorkflow: (name: string, description: string) => void;
}

// Utility: generate slug from name
const toSlug = (name: string) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const Dashboard: React.FC<DashboardProps> = ({
  workflows,
  onSelectWorkflow,
  onDeleteWorkflow,
  onCreateWorkflow,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<"all" | "published" | "draft" | "deployed">("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newWfName, setNewWfName] = useState("");
  const [newWfDesc, setNewWfDesc] = useState("");
  const [workflowToDelete, setWorkflowToDelete] = useState<any | null>(null);
  const [deployments, setDeployments] = useState<any[]>([]);
  const [runDeployment, setRunDeployment] = useState<any | null>(null);
  const [initialStateStr, setInitialStateStr] = useState("{\n  \n}");

  // Card hover state map
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  const fetchDeployments = () => {
    api
      .listDeployments()
      .then((data) => setDeployments(data))
      .catch((err) => console.error("Failed to load deployments:", err));
  };

  useEffect(() => {
    fetchDeployments();
  }, [workflows]);

  const isDraft = (wf: any) => {
    return !wf.version || wf.version === "0.0.0-draft" || wf.version.includes("draft");
  };

  const filteredWorkflows = workflows.filter((wf) => {
    const matchesSearch =
      (wf.name || wf.id || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (wf.id || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (wf.description || "").toLowerCase().includes(searchQuery.toLowerCase());

    const isWfDraft = isDraft(wf);
    const matchesTab =
      filterTab === "all" ||
      (filterTab === "published" && !isWfDraft) ||
      (filterTab === "draft" && isWfDraft);

    return matchesSearch && matchesTab;
  });

  const totalCount = workflows.length;
  const draftCount = workflows.filter(isDraft).length;
  const publishedCount = totalCount - draftCount;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWfName.trim()) return;
    onCreateWorkflow(newWfName.trim(), newWfDesc.trim());
    setNewWfName("");
    setNewWfDesc("");
    setShowCreateModal(false);
  };

  const confirmDelete = (wf: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setWorkflowToDelete(wf);
  };

  const handleDeleteSubmit = () => {
    if (workflowToDelete) {
      onDeleteWorkflow(workflowToDelete.id);
      setWorkflowToDelete(null);
    }
  };

  const [deploymentToDelete, setDeploymentToDelete] = useState<any | null>(null);

  const confirmDeleteDeployment = (dep: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeploymentToDelete(dep);
  };

  const handleDeleteDeploymentSubmit = async () => {
    if (deploymentToDelete) {
      try {
        await api.deleteDeployment(deploymentToDelete.id);
        setDeploymentToDelete(null);
        fetchDeployments();
      } catch (err: any) {
        alert(`Failed to delete deployment: ${err.message || String(err)}`);
      }
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return "Unknown date";
      return date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Unknown date";
    }
  };

  const tabs: { key: "all" | "published" | "draft" | "deployed"; label: string; count: number }[] = [
    { key: "all", label: "All Workflows", count: totalCount },
    { key: "published", label: "Published", count: publishedCount },
    { key: "draft", label: "Drafts", count: draftCount },
    { key: "deployed", label: "Production Deployments", count: deployments.length },
  ];

  return (
    <div
      style={{
        flex: 1,
        overflowY: "auto",
        background: "var(--bg)",
        color: "var(--text)",
        minHeight: "100vh",
      }}
    >
      {/* Sticky Header Bar */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 40,
          height: 60,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 28px",
          background: "rgba(22,22,22,0.85)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        {/* Left: Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <circle cx="13" cy="13" r="12" stroke="var(--green)" strokeWidth="1.5" />
            <circle cx="13" cy="7" r="2.5" fill="var(--green)" />
            <circle cx="7" cy="19" r="2.5" fill="var(--green)" opacity="0.7" />
            <circle cx="19" cy="19" r="2.5" fill="var(--green)" opacity="0.7" />
            <line x1="13" y1="9.5" x2="7" y2="16.5" stroke="var(--green)" strokeWidth="1.2" opacity="0.6" />
            <line x1="13" y1="9.5" x2="19" y2="16.5" stroke="var(--green)" strokeWidth="1.2" opacity="0.6" />
          </svg>
          <span
            style={{
              fontFamily: "var(--font-heading)",
              fontWeight: 700,
              fontSize: 17,
              letterSpacing: "-0.02em",
              color: "var(--text)",
            }}
          >
            Workflow Orchestrator
          </span>
        </div>

        {/* Right: Docs link + Avatar */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <button
            style={{
              background: "none",
              border: "none",
              color: "var(--text-dim)",
              fontSize: 13,
              cursor: "pointer",
              padding: "5px 8px",
              borderRadius: "var(--r-sm)",
            }}
          >
            Docs &amp; API
          </button>
          <div
            style={{
              width: 1,
              height: 22,
              background: "var(--border)",
            }}
          />
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: "linear-gradient(135deg, var(--green), var(--green-bright))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 11,
              fontWeight: 700,
              color: "#11210a",
              letterSpacing: "0.02em",
              flexShrink: 0,
            }}
          >
            WO
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div
        style={{
          maxWidth: 1240,
          margin: "0 auto",
          padding: "32px 28px",
        }}
      >
        {/* Title Row */}
        <div style={{ marginBottom: 24 }}>
          <h1
            style={{
              fontFamily: "var(--font-heading)",
              fontSize: 30,
              fontWeight: 600,
              color: "var(--text)",
              margin: 0,
              lineHeight: 1.2,
            }}
          >
            Workflow Hub
          </h1>
          <p
            style={{
              fontSize: 14,
              color: "var(--text-dim)",
              margin: "6px 0 0",
            }}
          >
            Orchestrate, simulate and deploy decisioning pipelines.
          </p>
        </div>

        {/* Stat Strip */}
        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: "var(--r-lg)",
            display: "flex",
            marginBottom: 28,
            overflow: "hidden",
          }}
        >
          {[
            { label: "Total Workflows", value: totalCount, dot: "var(--blue)" },
            { label: "Published Systems", value: publishedCount, dot: "var(--green)" },
            { label: "Draft Schemas", value: draftCount, dot: "var(--amber)" },
          ].map((stat, i) => (
            <div
              key={stat.label}
              style={{
                flex: 1,
                padding: "20px 28px",
                borderLeft: i > 0 ? "1px solid var(--border)" : "none",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 7,
                  marginBottom: 10,
                }}
              >
                <div
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: stat.dot,
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontSize: 12,
                    color: "var(--text-dim)",
                    fontWeight: 500,
                  }}
                >
                  {stat.label}
                </span>
              </div>
              <div
                style={{
                  fontFamily: "var(--font-heading)",
                  fontSize: 32,
                  fontWeight: 600,
                  color: "var(--text)",
                  lineHeight: 1,
                }}
              >
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Control Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            marginBottom: 22,
            flexWrap: "wrap",
          }}
        >
          {/* Search */}
          <div style={{ position: "relative", maxWidth: 360, flex: "1 1 220px" }}>
            <Search
              style={{
                position: "absolute",
                left: 11,
                top: "50%",
                transform: "translateY(-50%)",
                width: 14,
                height: 14,
                color: "var(--text-faint)",
                pointerEvents: "none",
              }}
            />
            <input
              type="text"
              placeholder="Search by name, ID or description…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                paddingLeft: 34,
                paddingRight: 12,
                paddingTop: 8,
                paddingBottom: 8,
                background: "var(--bg-input)",
                border: "1px solid var(--border)",
                borderRadius: "var(--r-md)",
                color: "var(--text)",
                fontSize: 13,
                outline: "none",
                boxSizing: "border-box",
              }}
              onFocus={(e) => {
                e.target.style.borderColor = "var(--border-strong)";
              }}
              onBlur={(e) => {
                e.target.style.borderColor = "var(--border)";
              }}
            />
          </div>

          {/* Filter Tabs */}
          <div
            style={{
              display: "flex",
              background: "var(--bg-elev)",
              border: "1px solid var(--border)",
              borderRadius: "var(--r-md)",
              padding: 4,
              gap: 4,
            }}
          >
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilterTab(tab.key)}
                style={{
                  padding: "5px 12px",
                  borderRadius: 6,
                  border: "none",
                  background: filterTab === tab.key ? "var(--bg-card-hover)" : "transparent",
                  color: filterTab === tab.key ? "var(--text)" : "var(--text-dim)",
                  fontSize: 12.5,
                  fontWeight: 500,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  transition: "background 0.15s, color 0.15s",
                }}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          {/* New Workflow Button */}
          <button
            onClick={() => setShowCreateModal(true)}
            style={{
              marginLeft: "auto",
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              background: "var(--green)",
              color: "#11210a",
              fontWeight: 600,
              fontSize: 13,
              padding: "8px 16px",
              borderRadius: "var(--r-md)",
              border: "none",
              cursor: "pointer",
            }}
          >
            <Plus style={{ width: 15, height: 15 }} />
            New Workflow
          </button>
        </div>

        {/* Grid / Content */}
        {filterTab === "deployed" ? (
          deployments.length === 0 ? (
            <EmptyState icon={<Cpu style={{ width: 32, height: 32 }} />} message="No production deployments found." />
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
                gap: 20,
              }}
            >
              {deployments
                .filter(
                  (dep) =>
                    dep.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    dep.id.toLowerCase().includes(searchQuery.toLowerCase())
                )
                .map((dep) => {
                  const nodeCount = dep.nodes?.length || 0;
                  const edgeCount = dep.flows?.length || 0;
                  return (
                    <div
                      key={dep.id}
                      style={{
                        background: "var(--bg-card)",
                        border: "1px solid var(--border)",
                        borderRadius: "var(--r-lg)",
                        padding: "20px 20px 18px",
                        minHeight: 168,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        boxShadow: "var(--shadow-card)",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                          <h3 style={{ fontSize: 16.5, fontWeight: 600, color: "var(--text)", margin: 0 }}>
                            {dep.name}
                          </h3>
                          <span
                            style={{
                              fontSize: 11,
                              fontFamily: "var(--font-mono)",
                              fontWeight: 600,
                              color: "var(--blue)",
                              background: "var(--blue-dim)",
                              padding: "2px 8px",
                              borderRadius: 4,
                            }}
                          >
                            v{dep.version}
                          </span>
                        </div>
                        <p style={{ fontSize: 12, color: "var(--text-faint)", fontFamily: "var(--font-mono)", margin: 0 }}>
                          {dep.id}
                        </p>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginTop: 16,
                          paddingTop: 14,
                          borderTop: "1px solid var(--border-faint)",
                        }}
                      >
                        <div style={{ display: "flex", gap: 14, fontSize: 12.5, color: "var(--text-faint)" }}>
                          <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                            <Layers style={{ width: 12, height: 12 }} />
                            {nodeCount} nodes
                          </span>
                          <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                            <GitFork style={{ width: 12, height: 12 }} />
                            {edgeCount} flows
                          </span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <button
                            onClick={() => {
                              setRunDeployment(dep);
                              setInitialStateStr("{\n  \n}");
                            }}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              background: "var(--blue)",
                              color: "#0a1521",
                              fontWeight: 600,
                              fontSize: 12,
                              padding: "6px 12px",
                              borderRadius: "var(--r-sm)",
                              border: "none",
                              cursor: "pointer",
                            }}
                          >
                            <Play style={{ width: 12, height: 12 }} />
                            Run
                          </button>
                          <button
                            onClick={(e) => confirmDeleteDeployment(dep, e)}
                            style={{
                              width: 28,
                              height: 28,
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              background: "transparent",
                              border: "1px solid var(--border)",
                              borderRadius: "var(--r-sm)",
                              color: "var(--coral)",
                              cursor: "pointer",
                              flexShrink: 0,
                            }}
                          >
                            <Trash2 style={{ width: 13, height: 13 }} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          )
        ) : filteredWorkflows.length === 0 ? (
          <EmptyState
            icon={<Search style={{ width: 32, height: 32 }} />}
            message="No workflows match your filters."
          />
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
              gap: 20,
            }}
          >
            {filteredWorkflows.map((wf) => {
              const draft = isDraft(wf);
              const nodeCount = wf.nodes?.length || 0;
              const edgeCount = wf.edges?.length || 0;
              const isHovered = hoveredCard === wf.id;

              return (
                <div
                  key={wf.id}
                  onClick={() => onSelectWorkflow(wf.id, "design")}
                  onMouseEnter={() => setHoveredCard(wf.id)}
                  onMouseLeave={() => setHoveredCard(null)}
                  style={{
                    position: "relative",
                    minHeight: 168,
                    borderRadius: "var(--r-lg)",
                    background: isHovered ? "var(--bg-card-hover)" : "var(--bg-card)",
                    border: isHovered ? "1px solid var(--border-strong)" : "1px solid var(--border)",
                    cursor: "pointer",
                    boxShadow: "var(--shadow-card)",
                    transition: "background 0.15s, border-color 0.15s",
                    padding: "20px 20px 18px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    overflow: "hidden",
                  }}
                >
                  {/* Card Header */}
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        marginBottom: 8,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <h3
                          style={{
                            fontSize: 16.5,
                            fontWeight: 600,
                            color: "var(--text)",
                            margin: 0,
                            lineHeight: 1.3,
                          }}
                        >
                          {wf.name || wf.id || "Untitled Workflow"}
                        </h3>
                        {wf.deployed && (
                          <div
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: "50%",
                              background: "var(--violet)",
                              flexShrink: 0,
                            }}
                          />
                        )}
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          fontFamily: "var(--font-mono)",
                          fontWeight: 600,
                          color: draft ? "var(--text-faint)" : "var(--green)",
                          background: draft ? "rgba(255,255,255,0.05)" : "var(--green-dim)",
                          padding: "2px 8px",
                          borderRadius: 4,
                          flexShrink: 0,
                        }}
                      >
                        {draft ? "Draft" : `v${wf.version}`}
                      </span>
                    </div>

                    {/* Description */}
                    <p
                      style={{
                        fontSize: 13,
                        color: "var(--text-dim)",
                        lineHeight: 1.55,
                        margin: 0,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {wf.description || "No description provided."}
                    </p>
                  </div>

                  {/* Meta row (fade out on hover) */}
                  <div
                    style={{
                      display: "flex",
                      gap: 14,
                      fontSize: 12.5,
                      color: "var(--text-faint)",
                      marginTop: 14,
                      opacity: isHovered ? 0 : 1,
                      transition: "opacity 0.15s",
                      pointerEvents: isHovered ? "none" : "auto",
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                      <Layers style={{ width: 12, height: 12 }} />
                      {nodeCount} nodes
                    </span>
                    <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                      <GitFork style={{ width: 12, height: 12 }} />
                      {edgeCount} edges
                    </span>
                    <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                      <Clock style={{ width: 12, height: 12 }} />
                      {formatDate(wf.updatedAt)}
                    </span>
                  </div>

                  {/* Hover Actions */}
                  {isHovered && (
                    <div
                      style={{
                        position: "absolute",
                        bottom: 18,
                        left: 18,
                        right: 18,
                        display: "flex",
                        gap: 8,
                        alignItems: "center",
                        opacity: isHovered ? 1 : 0,
                        transition: "opacity 0.15s",
                      }}
                    >
                      {/* Open Canvas */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectWorkflow(wf.id, "design");
                        }}
                        style={{
                          flex: 1,
                          padding: "7px 0",
                          background: "var(--bg-elev)",
                          border: "1px solid var(--border)",
                          borderRadius: "var(--r-sm)",
                          color: "var(--text)",
                          fontSize: 12.5,
                          fontWeight: 500,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 6,
                        }}
                      >
                        <Layers style={{ width: 13, height: 13 }} />
                        Open Canvas
                      </button>

                      {/* Simulate (only published) */}
                      {!draft && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectWorkflow(wf.id, "execution");
                          }}
                          style={{
                            flex: 1,
                            padding: "7px 0",
                            background: "transparent",
                            border: "1px solid var(--green)",
                            borderRadius: "var(--r-sm)",
                            color: "var(--green)",
                            fontSize: 12.5,
                            fontWeight: 500,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 6,
                          }}
                        >
                          <Play style={{ width: 13, height: 13 }} />
                          Simulate
                        </button>
                      )}

                      {/* Delete */}
                      <button
                        onClick={(e) => confirmDelete(wf, e)}
                        style={{
                          width: 34,
                          height: 34,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          background: "transparent",
                          border: "1px solid var(--border)",
                          borderRadius: "var(--r-sm)",
                          color: "var(--coral)",
                          cursor: "pointer",
                          flexShrink: 0,
                        }}
                      >
                        <Trash2 style={{ width: 14, height: 14 }} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            backdropFilter: "blur(3px)",
            WebkitBackdropFilter: "blur(3px)",
            zIndex: 50,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
          onClick={() => setShowCreateModal(false)}
        >
          <div
            style={{
              width: 480,
              background: "var(--bg-elev)",
              border: "1px solid var(--border-strong)",
              borderRadius: "var(--r-xl)",
              boxShadow: "var(--shadow-pop)",
              padding: "28px 28px 24px",
              position: "relative",
              animation: "popIn 0.18s cubic-bezier(0.34,1.56,0.64,1)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowCreateModal(false)}
              style={{
                position: "absolute",
                right: 16,
                top: 16,
                background: "none",
                border: "none",
                color: "var(--text-dim)",
                cursor: "pointer",
                padding: 4,
                borderRadius: "var(--r-sm)",
              }}
            >
              <X style={{ width: 16, height: 16 }} />
            </button>

            <h2
              style={{
                fontSize: 17,
                fontWeight: 600,
                color: "var(--text)",
                margin: "0 0 4px",
                fontFamily: "var(--font-heading)",
              }}
            >
              New Workflow
            </h2>
            <p style={{ fontSize: 13, color: "var(--text-dim)", margin: "0 0 24px" }}>
              Create a new decisioning workflow from scratch.
            </p>

            <form onSubmit={handleCreateSubmit}>
              <div style={{ marginBottom: 16 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 11,
                    fontWeight: 600,
                    color: "var(--text-dim)",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    marginBottom: 6,
                  }}
                >
                  Workflow Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Loan Eligibility Verification"
                  value={newWfName}
                  onChange={(e) => setNewWfName(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    background: "var(--bg-input)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--r-md)",
                    color: "var(--text)",
                    fontSize: 13,
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                  onFocus={(e) => (e.target.style.borderColor = "var(--border-strong)")}
                  onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 11,
                    fontWeight: 600,
                    color: "var(--text-dim)",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    marginBottom: 6,
                  }}
                >
                  Description <span style={{ color: "var(--text-faint)", textTransform: "none", fontWeight: 400 }}>(optional)</span>
                </label>
                <textarea
                  placeholder="Describe the objective and policies of this workflow..."
                  value={newWfDesc}
                  onChange={(e) => setNewWfDesc(e.target.value)}
                  rows={3}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    background: "var(--bg-input)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--r-md)",
                    color: "var(--text)",
                    fontSize: 13,
                    outline: "none",
                    resize: "none",
                    boxSizing: "border-box",
                  }}
                  onFocus={(e) => (e.target.style.borderColor = "var(--border-strong)")}
                  onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
                />
              </div>

              {/* Slug preview */}
              {newWfName.trim() && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 20,
                    padding: "8px 12px",
                    background: "var(--bg-sunken)",
                    borderRadius: "var(--r-sm)",
                    border: "1px solid var(--border-faint)",
                  }}
                >
                  <span style={{ fontSize: 12, color: "var(--text-faint)" }}>Slug:</span>
                  <span
                    style={{
                      fontSize: 12,
                      fontFamily: "var(--font-mono)",
                      color: "var(--green-bright)",
                    }}
                  >
                    {toSlug(newWfName)}
                  </span>
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10,
                  paddingTop: 20,
                  borderTop: "1px solid var(--border)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{
                    padding: "8px 16px",
                    background: "transparent",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--r-md)",
                    color: "var(--text-dim)",
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newWfName.trim()}
                  style={{
                    padding: "8px 18px",
                    background: "var(--green)",
                    border: "none",
                    borderRadius: "var(--r-md)",
                    color: "#11210a",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: newWfName.trim() ? "pointer" : "not-allowed",
                    opacity: newWfName.trim() ? 1 : 0.5,
                  }}
                >
                  Create &amp; Open
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {workflowToDelete && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            backdropFilter: "blur(3px)",
            WebkitBackdropFilter: "blur(3px)",
            zIndex: 50,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
          onClick={() => setWorkflowToDelete(null)}
        >
          <div
            style={{
              width: 420,
              background: "var(--bg-elev)",
              border: "1px solid var(--border-strong)",
              borderRadius: "var(--r-xl)",
              boxShadow: "var(--shadow-pop)",
              padding: "28px 28px 24px",
              animation: "popIn 0.18s cubic-bezier(0.34,1.56,0.64,1)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  padding: 8,
                  background: "rgba(255,111,97,0.12)",
                  borderRadius: "var(--r-sm)",
                  border: "1px solid rgba(255,111,97,0.2)",
                  color: "var(--coral)",
                  display: "flex",
                }}
              >
                <AlertTriangle style={{ width: 18, height: 18 }} />
              </div>
              <h2
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  color: "var(--text)",
                  margin: 0,
                  fontFamily: "var(--font-heading)",
                }}
              >
                Delete Workflow
              </h2>
            </div>
            <p style={{ fontSize: 13, color: "var(--text-dim)", lineHeight: 1.6, margin: "0 0 24px" }}>
              Are you sure you want to delete{" "}
              <span style={{ fontWeight: 600, color: "var(--text)" }}>
                "{workflowToDelete.name}"
              </span>
              ? This will permanently delete the workflow, all version snapshots, history, and simulation runs. This action cannot be undone.
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                paddingTop: 18,
                borderTop: "1px solid var(--border)",
              }}
            >
              <button
                type="button"
                onClick={() => setWorkflowToDelete(null)}
                style={{
                  padding: "8px 16px",
                  background: "transparent",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--r-md)",
                  color: "var(--text-dim)",
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteSubmit}
                style={{
                  padding: "8px 18px",
                  background: "var(--coral)",
                  border: "none",
                  borderRadius: "var(--r-md)",
                  color: "#fff",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Deployment Confirmation Modal */}
      {deploymentToDelete && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            backdropFilter: "blur(3px)",
            WebkitBackdropFilter: "blur(3px)",
            zIndex: 50,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
          onClick={() => setDeploymentToDelete(null)}
        >
          <div
            style={{
              width: 420,
              background: "var(--bg-elev)",
              border: "1px solid var(--border-strong)",
              borderRadius: "var(--r-xl)",
              boxShadow: "var(--shadow-pop)",
              padding: "28px 28px 24px",
              animation: "popIn 0.18s cubic-bezier(0.34,1.56,0.64,1)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  padding: 8,
                  background: "rgba(255,111,97,0.12)",
                  borderRadius: "var(--r-sm)",
                  border: "1px solid rgba(255,111,97,0.2)",
                  color: "var(--coral)",
                  display: "flex",
                }}
              >
                <AlertTriangle style={{ width: 18, height: 18 }} />
              </div>
              <h2
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  color: "var(--text)",
                  margin: 0,
                  fontFamily: "var(--font-heading)",
                }}
              >
                Delete Production Deployment
              </h2>
            </div>
            <p style={{ fontSize: 13, color: "var(--text-dim)", lineHeight: 1.6, margin: "0 0 24px" }}>
              Are you sure you want to delete the production deployment{" "}
              <span style={{ fontWeight: 600, color: "var(--text)" }}>
                "{deploymentToDelete.name || deploymentToDelete.id}"
              </span>
              ? This will remove the deployment from production, but the underlying workflow draft will remain intact. This action cannot be undone.
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                paddingTop: 18,
                borderTop: "1px solid var(--border)",
              }}
            >
              <button
                type="button"
                onClick={() => setDeploymentToDelete(null)}
                style={{
                  padding: "8px 16px",
                  background: "transparent",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--r-md)",
                  color: "var(--text-dim)",
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteDeploymentSubmit}
                style={{
                  padding: "8px 18px",
                  background: "var(--coral)",
                  border: "none",
                  borderRadius: "var(--r-md)",
                  color: "#fff",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Run Production Execution Modal */}
      {runDeployment && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            backdropFilter: "blur(3px)",
            WebkitBackdropFilter: "blur(3px)",
            zIndex: 50,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
          onClick={() => setRunDeployment(null)}
        >
          <div
            style={{
              width: 480,
              background: "var(--bg-elev)",
              border: "1px solid var(--border-strong)",
              borderRadius: "var(--r-xl)",
              boxShadow: "var(--shadow-pop)",
              padding: "28px 28px 24px",
              position: "relative",
              animation: "popIn 0.18s cubic-bezier(0.34,1.56,0.64,1)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setRunDeployment(null)}
              style={{
                position: "absolute",
                right: 16,
                top: 16,
                background: "none",
                border: "none",
                color: "var(--text-dim)",
                cursor: "pointer",
                padding: 4,
                borderRadius: "var(--r-sm)",
              }}
            >
              <X style={{ width: 16, height: 16 }} />
            </button>

            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <Cpu style={{ width: 16, height: 16, color: "var(--blue)" }} />
              <h2
                style={{
                  fontSize: 17,
                  fontWeight: 600,
                  color: "var(--text)",
                  margin: 0,
                  fontFamily: "var(--font-heading)",
                }}
              >
                Run Production Deployment
              </h2>
            </div>
            <p style={{ fontSize: 13, color: "var(--text-dim)", margin: "0 0 20px" }}>
              Start a persistent execution of{" "}
              <span style={{ fontWeight: 600, color: "var(--text)" }}>
                "{runDeployment.name}" (v{runDeployment.version})
              </span>
              .
            </p>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 11,
                  fontWeight: 600,
                  color: "var(--text-dim)",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  marginBottom: 6,
                }}
              >
                Initial State (JSON)
              </label>
              <textarea
                value={initialStateStr}
                onChange={(e) => setInitialStateStr(e.target.value)}
                rows={6}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  background: "var(--bg-input)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--r-md)",
                  color: "var(--text)",
                  fontSize: 13,
                  fontFamily: "var(--font-mono)",
                  outline: "none",
                  resize: "none",
                  boxSizing: "border-box",
                }}
                onFocus={(e) => (e.target.style.borderColor = "var(--border-strong)")}
                onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
              />
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                paddingTop: 20,
                borderTop: "1px solid var(--border)",
                marginTop: 20,
              }}
            >
              <button
                type="button"
                onClick={() => setRunDeployment(null)}
                style={{
                  padding: "8px 16px",
                  background: "transparent",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--r-md)",
                  color: "var(--text-dim)",
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const parsed = JSON.parse(initialStateStr);
                    await api.executeDeployment(runDeployment.id, parsed);
                    alert(`Production execution initiated successfully for deployment ${runDeployment.name}!`);
                    setRunDeployment(null);
                  } catch (err: any) {
                    alert(`Failed to start production execution: ${err.message || String(err)}`);
                  }
                }}
                style={{
                  padding: "8px 18px",
                  background: "var(--blue)",
                  border: "none",
                  borderRadius: "var(--r-md)",
                  color: "#0a1521",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Trigger Execution
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes popIn {
          from { opacity: 0; transform: scale(0.94) translateY(6px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </div>
  );
};

// Empty state helper
const EmptyState: React.FC<{ icon: React.ReactNode; message: string }> = ({ icon, message }) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: 80,
      color: "var(--text-faint)",
      textAlign: "center",
    }}
  >
    <div style={{ marginBottom: 14, opacity: 0.4 }}>{icon}</div>
    <p style={{ fontSize: 14, color: "var(--text-dim)", margin: 0 }}>{message}</p>
  </div>
);
