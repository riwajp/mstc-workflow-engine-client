import React, { useState, useEffect } from "react";
import { 
  Plus, 
  Search, 
  Trash2, 
  Play, 
  GitFork, 
  Cpu, 
  Layers, 
  FileText, 
  Clock, 
  X, 
  AlertTriangle 
} from "lucide-react";
import api from "../api.js";

interface DashboardProps {
  workflows: any[];
  onSelectWorkflow: (id: string, mode: "design" | "execution" | "docs") => void;
  onDeleteWorkflow: (id: string) => void;
  onCreateWorkflow: (name: string, description: string) => void;
}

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

  const fetchDeployments = () => {
    api.listDeployments()
      .then((data) => setDeployments(data))
      .catch((err) => console.error("Failed to load deployments:", err));
  };

  useEffect(() => {
    fetchDeployments();
  }, [workflows]);

  // Helper to determine if a workflow is a draft
  const isDraft = (wf: any) => {
    return !wf.version || wf.version === "0.0.0-draft" || wf.version.includes("draft");
  };

  // Filter workflows based on query and tab selection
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

  // Calculate statistics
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
    e.stopPropagation(); // prevent opening card
    setWorkflowToDelete(wf);
  };

  const handleDeleteSubmit = () => {
    if (workflowToDelete) {
      onDeleteWorkflow(workflowToDelete.id);
      setWorkflowToDelete(null);
    }
  };

  // Format date safely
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

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-zinc-950 text-font-white p-8 custom-scrollbar">
      {/* Top Banner section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-linear-to-r from-brand-green to-lime-400 bg-clip-text text-transparent">
            Workflow Studio
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Build, test, and orchestrate automated AI & human review verification workflows.
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center space-x-2 bg-brand-green hover:bg-brand-green/90 text-font-black font-bold px-4 py-2.5 rounded-xl text-xs transition-all shadow-lg shadow-brand-green/10 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Workflow</span>
        </button>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-zinc-900/40 border border-zinc-900 rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-blue-500/10 rounded-xl border border-blue-500/20 text-blue-400">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold">{totalCount}</div>
            <div className="text-zinc-400 text-[11px] uppercase tracking-wider font-semibold">Total Pipelines</div>
          </div>
        </div>
        <div className="bg-zinc-900/40 border border-zinc-900 rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-brand-green/10 rounded-xl border border-brand-green/20 text-brand-green">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold">{publishedCount}</div>
            <div className="text-zinc-400 text-[11px] uppercase tracking-wider font-semibold">Published Systems</div>
          </div>
        </div>
        <div className="bg-zinc-900/40 border border-zinc-900 rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-400">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold">{draftCount}</div>
            <div className="text-zinc-400 text-[11px] uppercase tracking-wider font-semibold">Draft Schemas</div>
          </div>
        </div>
      </div>

      {/* Control bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-zinc-900 pb-4 mb-6 gap-4">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search workflows by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-zinc-900/50 border border-zinc-800 focus:border-brand-green/40 focus:bg-zinc-900/80 rounded-xl text-xs text-font-white placeholder-zinc-500 transition-all"
          />
        </div>

        {/* Filters */}
        <div className="flex bg-zinc-900/60 p-0.5 rounded-xl border border-zinc-900 space-x-0.5 w-full md:w-auto">
          <button
            onClick={() => setFilterTab("all")}
            className={`flex-1 md:flex-initial px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterTab === "all"
                ? "bg-zinc-800 text-font-white border border-zinc-700/30 shadow-sm"
                : "text-zinc-400 hover:text-font-white"
            }`}
          >
            All Workflows ({totalCount})
          </button>
          <button
            onClick={() => setFilterTab("published")}
            className={`flex-1 md:flex-initial px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterTab === "published"
                ? "bg-zinc-800 text-font-white border border-zinc-700/30 shadow-sm"
                : "text-zinc-400 hover:text-font-white"
            }`}
          >
            Published ({publishedCount})
          </button>
          <button
            onClick={() => setFilterTab("draft")}
            className={`flex-1 md:flex-initial px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterTab === "draft"
                ? "bg-zinc-800 text-font-white border border-zinc-700/30 shadow-sm"
                : "text-zinc-400 hover:text-font-white"
            }`}
          >
            Drafts ({draftCount})
          </button>
          <button
            onClick={() => setFilterTab("deployed")}
            className={`flex-1 md:flex-initial px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterTab === "deployed"
                ? "bg-zinc-800 text-font-white border border-zinc-700/30 shadow-sm"
                : "text-zinc-400 hover:text-font-white"
            }`}
          >
            Production Deployments ({deployments.length})
          </button>
        </div>
      </div>

      {/* Workflow/Deployment grid */}
      {filterTab === "deployed" ? (
        deployments.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-zinc-900 rounded-3xl p-12 text-center bg-zinc-900/10 min-h-[300px]">
            <div className="bg-zinc-900/80 p-4 rounded-full border border-zinc-800/50 mb-4 text-zinc-555">
              <Cpu className="w-8 h-8" />
            </div>
            <h3 className="text-sm font-bold text-zinc-300">No production deployments found</h3>
            <p className="text-zinc-500 text-xs mt-1 max-w-sm">
              Deploy your first workflow from the Canvas Designer to make it available for production-ready, persistent runtimes.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {deployments
              .filter((dep) => dep.name.toLowerCase().includes(searchQuery.toLowerCase()) || dep.id.toLowerCase().includes(searchQuery.toLowerCase()))
              .map((dep) => {
                const nodeCount = dep.nodes?.length || 0;
                const edgeCount = dep.flows?.length || 0;

                return (
                  <div
                    key={dep.id}
                    className="group relative bg-zinc-900/30 border border-zinc-900 hover:border-sky-500/30 rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-sky-500/5 flex flex-col justify-between h-[180px]"
                  >
                    <div>
                      <div className="flex justify-between items-start mb-2.5">
                        <div className="p-2 bg-zinc-950/80 rounded-xl border border-zinc-850 text-zinc-400 group-hover:text-sky-400 group-hover:border-sky-400/20 transition-colors">
                          <Cpu className="w-4 h-4" />
                        </div>
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded border uppercase tracking-wide font-mono bg-sky-500/5 text-sky-400 border-sky-400/20">
                          v{dep.version}
                        </span>
                      </div>

                      <h3 className="font-bold text-font-white text-sm group-hover:text-sky-400 transition-colors truncate max-w-[200px]" title={dep.name}>
                        {dep.name}
                      </h3>
                      
                      <p className="text-[10px] text-zinc-550 font-mono mt-1.5 select-all">
                        ID: {dep.id}
                      </p>
                    </div>

                    <div className="flex justify-between items-center border-t border-zinc-900/50 pt-3 mt-3">
                      <div className="flex items-center space-x-3 text-[10px] text-zinc-550">
                        <span className="flex items-center space-x-1">
                          <Layers className="w-3 h-3" />
                          <span>{nodeCount} Nodes</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <GitFork className="w-3 h-3" />
                          <span>{edgeCount} Flows</span>
                        </span>
                      </div>

                      <button
                        onClick={() => {
                          setRunDeployment(dep);
                          setInitialStateStr("{\n  \n}");
                        }}
                        className="flex items-center space-x-1 bg-sky-500 hover:bg-sky-400 text-font-black font-semibold px-3 py-1 rounded-lg text-[10px] transition-colors cursor-pointer"
                        title="Start Production Execution"
                      >
                        <Play className="w-3 h-3 text-font-black" />
                        <span>Run Production</span>
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        )
      ) : (
        filteredWorkflows.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-zinc-900 rounded-3xl p-12 text-center bg-zinc-900/10 min-h-[300px]">
            <div className="bg-zinc-900/80 p-4 rounded-full border border-zinc-800/50 mb-4 text-zinc-555">
              <GitFork className="w-8 h-8" />
            </div>
            <h3 className="text-sm font-bold text-zinc-300">No workflows found</h3>
            <p className="text-zinc-555 text-xs mt-1 max-w-sm">
              {searchQuery 
                ? "We couldn't find any workflows matching your search query. Try adjusting your filters."
                : "Kickstart your workspace by creating a workflow pipeline from scratch."}
            </p>
            {!searchQuery && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="mt-4 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 hover:text-font-white text-xs px-4 py-2 rounded-xl transition-all cursor-pointer"
              >
                Get Started
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredWorkflows.map((wf) => {
              const draft = isDraft(wf);
              const nodeCount = wf.nodes?.length || 0;
              const edgeCount = wf.edges?.length || 0;

              return (
                <div
                  key={wf.id}
                  onClick={() => onSelectWorkflow(wf.id, "docs")}
                  className="group relative bg-zinc-900/30 hover:bg-zinc-900/60 border border-zinc-900 hover:border-brand-green/30 rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-green/5 cursor-pointer flex flex-col justify-between h-[180px]"
                >
                  <div>
                    <div className="flex justify-between items-start mb-2.5">
                      <div className="p-2 bg-zinc-950/80 rounded-xl border border-zinc-850 text-zinc-400 group-hover:text-brand-green group-hover:border-brand-green/20 transition-colors">
                        <GitFork className="w-4 h-4" />
                      </div>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded border uppercase tracking-wide font-mono ${
                        draft 
                          ? "bg-zinc-950/50 text-zinc-555 border-zinc-850" 
                          : "bg-brand-green/5 text-brand-green border-brand-green/20"
                      }`}>
                        {draft ? "Draft" : `v${wf.version}`}
                      </span>
                    </div>

                    <h3 className="font-bold text-font-white text-sm group-hover:text-brand-green transition-colors truncate max-w-[200px]" title={wf.name || wf.id}>
                      {wf.name || wf.id || "Untitled Workflow"}
                    </h3>
                    
                    <p className="text-zinc-555 text-xs mt-1.5 line-clamp-2 h-8 pr-2">
                      {wf.description || "No description provided."}
                    </p>
                  </div>

                  <div className="flex justify-between items-center border-t border-zinc-900/50 pt-3 mt-3">
                    <div className="flex items-center space-x-3 text-[10px] text-zinc-555">
                      <span className="flex items-center space-x-1">
                        <Layers className="w-3 h-3" />
                        <span>{nodeCount} Nodes</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <GitFork className="w-3 h-3" />
                        <span>{edgeCount} Edges</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Clock className="w-3 h-3" />
                        <span>{formatDate(wf.updatedAt)}</span>
                      </span>
                    </div>

                    <div className="flex items-center space-x-1 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectWorkflow(wf.id, "design");
                        }}
                        className="p-1.5 hover:bg-zinc-800/80 hover:text-font-white text-zinc-500 rounded-lg transition-colors cursor-pointer"
                        title="Open Designer"
                      >
                        <GitFork className="w-3.5 h-3.5" />
                      </button>
                      {!draft && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectWorkflow(wf.id, "execution");
                          }}
                          className="p-1.5 hover:bg-zinc-800/80 hover:text-brand-green text-zinc-500 rounded-lg transition-colors cursor-pointer"
                          title="Run Simulation"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={(e) => confirmDelete(wf, e)}
                        className="p-1.5 hover:bg-red-950/30 hover:text-red-400 text-zinc-555 rounded-lg transition-colors cursor-pointer"
                        title="Delete Workflow"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div 
            className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-2xl p-6 shadow-2xl relative animate-slide-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute right-4 top-4 text-zinc-500 hover:text-font-white p-1 rounded-lg hover:bg-zinc-850 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="text-base font-bold text-font-white mb-1">Create Workflow</h2>
            <p className="text-zinc-555 text-xs mb-6">
              Create a new workflow configuration. You can drag nodes to design the flow.
            </p>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                  Workflow Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Loan Eligibility Verification"
                  value={newWfName}
                  onChange={(e) => setNewWfName(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-855 focus:border-brand-green/40 rounded-xl text-xs text-font-white"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                  Description
                </label>
                <textarea
                  placeholder="Describe the objective and policies of this workflow..."
                  value={newWfDesc}
                  onChange={(e) => setNewWfDesc(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-855 focus:border-brand-green/40 rounded-xl text-xs text-font-white resize-none custom-scrollbar"
                />
              </div>

              <div className="flex justify-end space-x-2.5 pt-4 border-t border-zinc-900">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 hover:bg-zinc-850 text-zinc-400 hover:text-font-white border border-zinc-800 rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newWfName.trim()}
                  className="px-4 py-2 bg-brand-green hover:bg-brand-green/90 text-font-black font-bold rounded-xl text-xs transition-all shadow-lg shadow-brand-green/5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  Create Pipeline
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {workflowToDelete && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div 
            className="bg-zinc-900 border border-zinc-800 w-full max-w-sm rounded-2xl p-6 shadow-2xl relative animate-slide-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center space-x-3 mb-4 text-red-400">
              <div className="p-2 bg-red-950/50 rounded-xl border border-red-900/30">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h2 className="text-sm font-bold text-font-white">Delete Workflow</h2>
            </div>

            <p className="text-zinc-555 text-xs leading-relaxed mb-6">
              Are you sure you want to delete <span className="font-bold text-font-white">"{workflowToDelete.name}"</span>? 
              This will permanently delete the workflow, all version snapshots, history, and simulation runs. This action cannot be undone.
            </p>

            <div className="flex justify-end space-x-2.5 border-t border-zinc-900 pt-4">
              <button
                type="button"
                onClick={() => setWorkflowToDelete(null)}
                className="px-4 py-2 hover:bg-zinc-850 text-zinc-400 hover:text-font-white border border-zinc-800 rounded-xl text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteSubmit}
                className="px-4 py-2 bg-red-650 hover:bg-red-650/90 text-font-white font-bold rounded-xl text-xs transition-all cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Run Production Execution Modal */}
      {runDeployment && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div 
            className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-2xl p-6 shadow-2xl relative animate-slide-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setRunDeployment(null)}
              className="absolute right-4 top-4 text-zinc-500 hover:text-font-white p-1 rounded-lg hover:bg-zinc-850 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="text-base font-bold text-font-white mb-1 flex items-center space-x-2">
              <Cpu className="w-4 h-4 text-sky-400" />
              <span>Run Production Deployment</span>
            </h2>
            <p className="text-zinc-500 text-xs mb-4">
              Start a new, persistent background production execution of <span className="font-semibold text-font-white">"{runDeployment.name}" (v{runDeployment.version})</span>.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                  Initial State (JSON)
                </label>
                <textarea
                  value={initialStateStr}
                  onChange={(e) => setInitialStateStr(e.target.value)}
                  rows={6}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-850 focus:border-sky-400/40 rounded-xl text-xs text-font-white font-mono resize-none custom-scrollbar"
                />
              </div>

              <div className="flex justify-end space-x-2.5 pt-4 border-t border-zinc-900">
                <button
                  type="button"
                  onClick={() => setRunDeployment(null)}
                  className="px-4 py-2 hover:bg-zinc-850 text-zinc-400 hover:text-font-white border border-zinc-800 rounded-xl text-xs transition-colors cursor-pointer"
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
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-font-black font-bold rounded-xl text-xs transition-all shadow-lg shadow-sky-500/5 cursor-pointer"
                >
                  Trigger Execution
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
