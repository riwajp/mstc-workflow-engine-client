import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
} from "@xyflow/react";
import type { Connection, Edge, Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { HashRouter, Routes, Route, useNavigate, useParams, useSearchParams } from "react-router-dom";

import api from "./api.js";
import { Header } from "./components/Header.tsx";
import { Sidebar } from "./components/Sidebar.tsx";
import { NodePropertiesPanel } from "./components/NodePropertiesPanel.tsx";
import { SimulationPanel } from "./components/SimulationPanel.tsx";
import { CustomWorkflowNode } from "./components/CustomWorkflowNode.tsx";
import { Dashboard } from "./components/Dashboard.tsx";
import { WorkflowDocs } from "./components/WorkflowDocs.tsx";
import { StateViewerPanel } from "./components/StateViewerPanel.tsx";
import { AlertCircle, AlertTriangle, ChevronDown, ChevronUp, Cpu } from "lucide-react";

const nodeTypes = {
  custom: CustomWorkflowNode,
};

const DEFAULT_WORKFLOW_ID = "loan-processing-engine";

function WorkflowOrchestratorApp() {
  const navigate = useNavigate();
  const { workflowId } = useParams();
  const selectedWorkflowId = workflowId || null;

  const [searchParams, setSearchParams] = useSearchParams();
  const mode = (searchParams.get("mode") as "design" | "execution" | "docs") || "design";
  const setMode = (newMode: "design" | "execution" | "docs") => setSearchParams({ mode: newMode });

  // Registry catalog states
  const [nodeDefinitions, setNodeDefinitions] = useState<any[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const [humans, setHumans] = useState<any[]>([]);
  
  // Workflow states
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [workflow, setWorkflow] = useState<any | null>(null);
  const [workflowName, setWorkflowName] = useState("Loan Approval Engine");
  const [workflowVersion, setWorkflowVersion] = useState("1.0.0");
  const [validation, setValidation] = useState<{ isValid: boolean; errors: any[]; warnings: any[] } | null>(null);
  const [isValidationCollapsed, setIsValidationCollapsed] = useState(false);

  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState<any>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<any>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  // Execution states
  const [executions, setExecutions] = useState<any[]>([]);
  const [activeExecutionId, setActiveExecutionId] = useState<string | null>(null);

  // Drag and drop helper
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null);

  // Fetch catalog on mount
  useEffect(() => {
    const initData = async () => {
      try {
        const [defs, sks, wfs, hums] = await Promise.all([
          api.listNodeDefinitions(),
          api.listSkills(),
          api.listWorkflows(),
          api.listHumans(),
        ]);
        setNodeDefinitions(defs);
        setSkills(sks);
        setHumans(hums);
        setWorkflows(wfs);
      } catch (err) {
        console.error("Failed to load initial workspace: ", err);
      }
    };

    initData();
    refreshExecutions();
  }, []);

  // Synchronize canvas when selectedWorkflowId changes or nodeDefinitions/skills are loaded
  useEffect(() => {
    if (selectedWorkflowId && nodeDefinitions.length > 0) {
      api.getWorkflow(selectedWorkflowId)
        .then((wf) => {
          loadWorkflowIntoCanvas(wf);
        })
        .catch((err) => {
          console.error("Failed to load workflow: ", err);
          navigate("/");
        });
    } else if (!selectedWorkflowId) {
      setWorkflow(null);
      setNodes([]);
      setEdges([]);
    }
  }, [selectedWorkflowId, nodeDefinitions, skills]);

  const handleSelectWorkflow = async (id: string, modeType: "design" | "execution" | "docs") => {
    navigate(`/workflow/${id}?mode=${modeType}`);
  };

  const handleDeleteWorkflow = async (id: string) => {
    try {
      await api.deleteWorkflow(id);
      const updated = await api.listWorkflows();
      setWorkflows(updated);
      if (selectedWorkflowId === id) {
        navigate("/");
        setWorkflow(null);
      }
      refreshExecutions();
    } catch (err: any) {
      alert(`Deletion failed: ${err?.response?.data?.error || err.message}`);
    }
  };

  const handleCreateWorkflow = async (name: string, description: string) => {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const id = `${slug || "workflow"}-${randomSuffix}`;
    
    const newWf = {
      id,
      name,
      description,
      version: "0.0.0-draft",
      nodes: [],
      edges: [],
      metadata: {
        designerNodes: []
      }
    };

    try {
      await api.saveWorkflow(newWf);
      const updated = await api.listWorkflows();
      setWorkflows(updated);
      navigate(`/workflow/${id}?mode=design`);
    } catch (err: any) {
      alert(`Failed to create workflow: ${err?.response?.data?.error || err.message}`);
    }
  };

  const refreshExecutions = () => {
    api.listExecutions()
      .then((list) => setExecutions(list.reverse()))
      .catch(console.error);
  };

  const loadWorkflowIntoCanvas = (wf: any, skillsList: any[] = skills) => {
    setWorkflow(wf);
    setWorkflowName(wf.name);
    setWorkflowVersion(wf.version || "1.0.0");

    // Reconstruct React Flow nodes
    const canvasNodes = wf.nodes.map((node: any) => {
      const designPos = wf.metadata?.designerNodes?.find((d: any) => d.id === node.id);
      const def = nodeDefinitions.find((d) => d.id === node.nodeDefinitionId) || 
                  nodeDefinitions.find((d) => d.id === node.id.split("-").slice(0,-1).join("-")); // fallback

      const nodeSkills = node.implementedSkills || def?.implementedSkills || [];
      const needsHumanApproval = nodeSkills.some((skillId: string) => {
        const skillDef = (skillsList || []).find((s: any) => s.agent_skill_id === skillId);
        return skillDef?.verificationRequirement?.required === true;
      });

      return {
        id: node.id,
        type: "custom",
        position: designPos ? { x: designPos.x, y: designPos.y } : { x: Math.random() * 400, y: Math.random() * 400 },
        data: {
          label: node.label || def?.name || node.id,
          name: def?.name || node.id,
          nodeDefinitionId: node.nodeDefinitionId,
          inputMappings: node.inputMappings || {},
          outputMappings: node.outputMappings || {},
          category: def?.metadata?.category || "General",
          status: "pending", // default status
          isStartNode: node.nodeDefinitionId === "NODE-TRIGGER" ? (node.isStartNode || false) : false,
          isEndNode: node.isEndNode || false,
          implementedSkills: nodeSkills,
          assignedUser: node.assignedUser || "",
          needsHumanApproval,
          triggerId: node.triggerId || "",
          triggerParams: node.triggerParams || {},
        },
      };
    });

    // Reconstruct React Flow edges
    const canvasEdges = wf.edges.map((edge: any) => ({
      id: edge.id,
      source: edge.sourceNodeId,
      target: edge.targetNodeId,
      animated: true,
    }));

    setNodes(canvasNodes);
    setEdges(canvasEdges);
    runLiveValidation(canvasNodes, canvasEdges);
  };

  // Run live workflow validations
  const runLiveValidation = async (currentNodes: any[], currentEdges: any[]) => {
    if (!workflow) return;
    
    const wfObj = serializeWorkflow(currentNodes, currentEdges);
    try {
      const valResult = await api.validateWorkflow(wfObj);
      setValidation(valResult);
    } catch (err) {
      console.error(err);
    }
  };

  // Helper to map React Flow layout back to domain specs format
  const serializeWorkflow = (flowNodes: any[], flowEdges: any[]) => {
    return {
      id: workflow?.id || DEFAULT_WORKFLOW_ID,
      name: workflowName,
      version: workflowVersion,
      nodes: flowNodes.map((n) => ({
        id: n.id,
        nodeDefinitionId: n.data.nodeDefinitionId,
        label: n.data.label,
        inputMappings: n.data.inputMappings,
        outputMappings: n.data.outputMappings,
        isStartNode: n.data.isStartNode || false,
        isEndNode: n.data.isEndNode || false,
        implementedSkills: n.data.implementedSkills || [],
        assignedUser: n.data.assignedUser || "",
        triggerId: n.data.triggerId,
        triggerParams: n.data.triggerParams,
      })),
      edges: flowEdges.map((e) => ({
        id: e.id,
        sourceNodeId: e.source,
        targetNodeId: e.target,
      })),
      metadata: {
        designerNodes: flowNodes.map((n) => ({
          id: n.id,
          x: n.position.x,
          y: n.position.y,
        })),
      },
    };
  };

  // Sync node execution statuses in canvas when active execution changes
  useEffect(() => {
    if (mode === "execution" && activeExecutionId) {
      const active = executions.find((ex) => ex.id === activeExecutionId);
      if (active) {
        setNodes((prevNodes) =>
          prevNodes.map((node) => {
            const status = active.nodeStatuses[node.id] || "pending";
            return {
              ...node,
              data: {
                ...node.data,
                status,
                isStepModeActive: active.isStepMode,
              },
            };
          })
        );
      }
    } else {
      // Clear status badges back to pending in design mode
      setNodes((prevNodes) =>
        prevNodes.map((node) => ({
          ...node,
          data: {
            ...node.data,
            status: "pending",
            isStepModeActive: false,
          },
        }))
      );
    }
  }, [mode, activeExecutionId, executions]);

  // Connect Nodes
  const onConnect = useCallback(
    (params: Connection) => {
      let updatedNodes = [...nodes];
      const sourceNode = nodes.find((n) => n.id === params.source);
      const targetNode = nodes.find((n) => n.id === params.target);
      let nodesChanged = false;

      if (sourceNode && targetNode) {
        // Prepending to the start node shifts the start designation to the new source node
        // Only if the new source node is a NODE-TRIGGER
        if (targetNode.data.isStartNode) {
          if (sourceNode.data.nodeDefinitionId === "NODE-TRIGGER") {
            updatedNodes = updatedNodes.map((n) => {
              if (n.id === params.source) {
                return { ...n, data: { ...n.data, isStartNode: true } };
              }
              if (n.id === params.target) {
                return { ...n, data: { ...n.data, isStartNode: false } };
              }
              return n;
            });
            nodesChanged = true;
          } else {
            alert("Only Webhook Trigger nodes can be Start Nodes. Connection not allowed.");
            return;
          }
        }

        // Appending to the end node shifts the end designation to the new target node
        if (sourceNode.data.isEndNode) {
          updatedNodes = updatedNodes.map((n) => {
            if (n.id === params.target) {
              return { ...n, data: { ...n.data, isEndNode: true } };
            }
            if (n.id === params.source) {
              return { ...n, data: { ...n.data, isEndNode: false } };
            }
            return n;
          });
          nodesChanged = true;
        }
      }

      if (nodesChanged) {
        setNodes(updatedNodes);
      }

      setEdges((eds) => {
        const newEdges = addEdge({ ...params, animated: true }, eds);
        runLiveValidation(nodesChanged ? updatedNodes : nodes, newEdges);
        return newEdges;
      });
    },
    [nodes]
  );

  // Nodes & Edges modifications hooks
  const onNodesDelete = useCallback(
    (deleted: Node[]) => {
      if (deleted.some((d) => d.id === selectedNodeId)) {
        setSelectedNodeId(null);
      }
      const remainingNodes = nodes.filter((n) => !deleted.some((d) => d.id === n.id));
      setNodes(remainingNodes);

      const remainingEdges = edges.filter((e) => !deleted.some((d) => d.id === e.source || d.id === e.target));
      setEdges(remainingEdges);

      runLiveValidation(remainingNodes, remainingEdges);
    },
    [nodes, edges, selectedNodeId, setNodes, setEdges]
  );

  const onEdgesDelete = useCallback(
    (deleted: Edge[]) => {
      const remainingEdges = edges.filter((e) => !deleted.some((d) => d.id === e.id));
      setEdges(remainingEdges);
      runLiveValidation(nodes, remainingEdges);
    },
    [nodes, edges, setEdges]
  );

  const onReconnectStart = useCallback(
    (_event: any, _edge: Edge, _handleType: any) => {},
    []
  );

  const onReconnectEnd = useCallback(
    (_event: any, edge: Edge, _handleType: any) => {
      setTimeout(() => {
        setEdges((eds) => {
          const edgeExists = eds.some((e) => e.id === edge.id && e.source === edge.source && e.target === edge.target);
          if (edgeExists) {
            const remaining = eds.filter((e) => e.id !== edge.id);
            runLiveValidation(nodes, remaining);
            return remaining;
          }
          return eds;
        });
      }, 0);
    },
    [nodes]
  );

  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      setEdges((eds) => {
        const newEdges = eds.map((e) => {
          if (e.id === oldEdge.id) {
            return { ...e, source: newConnection.source!, target: newConnection.target! };
          }
          return e;
        });
        runLiveValidation(nodes, newEdges);
        return newEdges;
      });
    },
    [nodes]
  );

  // Handle Drag over & drop node from catalog sidebar
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      if (!reactFlowInstance || !reactFlowWrapper.current) return;

      const nodeDefinitionId = event.dataTransfer.getData("application/reactflow");
      if (!nodeDefinitionId) return;

      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const def = nodeDefinitions.find((d) => d.id === nodeDefinitionId);
      if (!def) return;

      // Generate a unique ID
      const count = nodes.filter((n) => n.data.nodeDefinitionId === nodeDefinitionId).length + 1;
      const newNodeId = `${nodeDefinitionId}-${Date.now().toString().slice(-4)}`;

      // Setup default mapping links (identity matching)
      const inputMappings: Record<string, string> = {};
      const outputMappings: Record<string, string> = {};

      Object.keys(def.inputSchema?.properties || {}).forEach((k) => {
        inputMappings[k] = k;
      });
      Object.keys(def.outputSchema?.properties || {}).forEach((k) => {
        outputMappings[k] = k;
      });

      const nodeSkills = def.implementedSkills || [];
      const needsHumanApproval = nodeSkills.some((skillId: string) => {
        const skillDef = skills.find((s) => s.agent_skill_id === skillId);
        return skillDef?.verificationRequirement?.required === true;
      });

      const newNode = {
        id: newNodeId,
        type: "custom",
        position,
        data: {
          label: `${def.name} ${count}`,
          name: def.name,
          nodeDefinitionId,
          inputMappings,
          outputMappings,
          category: def.metadata?.category || "General",
          status: "pending",
          implementedSkills: nodeSkills,
          assignedUser: "",
          needsHumanApproval,
          isStartNode: nodeDefinitionId === "NODE-TRIGGER",
          triggerId: nodeDefinitionId === "NODE-TRIGGER" ? "" : undefined,
          triggerParams: nodeDefinitionId === "NODE-TRIGGER" ? {} : undefined,
        },
      };

      const updatedNodes = [...nodes, newNode];
      setNodes(updatedNodes);
      setSelectedNodeId(newNodeId);
      runLiveValidation(updatedNodes, edges);
    },
    [reactFlowInstance, nodes, edges, nodeDefinitions, skills]
  );

  const handleExportJSON = () => {
    const serialized = serializeWorkflow(nodes, edges);
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(serialized, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${serialized.id || "workflow"}_export.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportJSON = (importedWf: any) => {
    if (!importedWf || !Array.isArray(importedWf.nodes)) {
      alert("Invalid workflow format. Missing nodes array.");
      return;
    }
    loadWorkflowIntoCanvas(importedWf);
  };

  // Save current workflow draft configuration
  const handleSaveDraft = async () => {
    const serialized = serializeWorkflow(nodes, edges);
    try {
      const savedWorkflow = await api.saveWorkflow(serialized);
      alert("Draft saved successfully!");

      // Update local workflow state with the saved workflow
      setWorkflow(savedWorkflow);
      setWorkflowName(savedWorkflow.name);
      setWorkflowVersion(savedWorkflow.version);

      const updated = await api.listWorkflows();
      setWorkflows(updated);
    } catch (err: any) {
      alert(`Failed to save draft: ${err?.response?.data?.error || err.message}`);
    }
  };

  // Publish workflow version (increments semver)
  const handlePublishVersion = async () => {
    const serialized = serializeWorkflow(nodes, edges);
    try {
      // 1. Save main workflow definition first
      const savedWorkflow = await api.saveWorkflow(serialized);

      // Update local workflow state with the saved workflow
      setWorkflow(savedWorkflow);
      setWorkflowName(savedWorkflow.name);

      // 2. Save and publish version snapshot using the serialized workflow ID
      const verRecord = await api.saveVersion(serialized.id, serialized);
      await api.publishVersion(serialized.id, verRecord.version);

      setWorkflowVersion(verRecord.version);
      alert(`Workflow version v${verRecord.version} published successfully!`);

      const updated = await api.listWorkflows();
      setWorkflows(updated);
    } catch (err: any) {
      alert(`Publishing failed: ${err?.response?.data?.error || err.message}`);
    }
  };

  // Deploy workflow version to production
  const handleDeployWorkflow = async () => {
    const serialized = serializeWorkflow(nodes, edges);
    try {
      // 1. Save main workflow definition first
      const savedWorkflow = await api.saveWorkflow(serialized);

      // Update local workflow state with the saved workflow
      setWorkflow(savedWorkflow);
      setWorkflowName(savedWorkflow.name);

      // 2. Save and publish version snapshot using the serialized workflow ID
      const verRecord = await api.saveVersion(serialized.id, serialized);
      await api.publishVersion(serialized.id, verRecord.version);

      // 3. Deploy
      await api.deployWorkflow(serialized.id, verRecord.version);

      setWorkflowVersion(verRecord.version);
      alert(`Workflow v${verRecord.version} deployed to production successfully!`);

      const updated = await api.listWorkflows();
      setWorkflows(updated);
    } catch (err: any) {
      alert(`Deployment failed: ${err?.response?.data?.error || err.message}`);
    }
  };

  // Apply properties editing changes
  const handleUpdateNodeProperties = (nodeId: string, updatedData: any) => {
    const updatedNodes = nodes.map((n) => {
      if (n.id === nodeId) {
        return { ...n, data: updatedData };
      }
      return n;
    });
    setNodes(updatedNodes);
    runLiveValidation(updatedNodes, edges);
  };

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      setNodes((nds) => {
        const remaining = nds.filter((n) => n.id !== nodeId);
        setEdges((eds) => {
          const remainingEdges = eds.filter((e) => e.source !== nodeId && e.target !== nodeId);
          runLiveValidation(remaining, remainingEdges);
          return remainingEdges;
        });
        return remaining;
      });
      setSelectedNodeId(null);
    },
    [setNodes, setEdges]
  );

  // Compile all unique state keys written/read in the graph for autocomplete bindings
  const getAllStateKeys = () => {
    const keys = new Set<string>();
    nodes.forEach((n) => {
      Object.values(n.data.inputMappings || {}).forEach((v) => {
        if (v) keys.add(v as string);
      });
      Object.values(n.data.outputMappings || {}).forEach((v) => {
        if (v) keys.add(v as string);
      });
    });
    return Array.from(keys);
  };

  if (!selectedWorkflowId) {
    return (
      <div className="flex flex-col h-screen bg-zinc-950 font-sans select-none overflow-hidden text-font-white">
        {/* Top Header for dashboard */}
        <header className="h-16 px-6 bg-zinc-950 border-b border-zinc-900 flex items-center justify-between z-10 select-none">
          <div className="flex items-center space-x-3">
            <div className="bg-brand-green/10 p-2 rounded-lg border border-brand-green/20">
              <Cpu className="w-4 h-4 text-brand-green" />
            </div>
            <span className="text-sm font-bold text-font-white font-heading tracking-wide">
              Workflow Orchestrator
            </span>
          </div>
        </header>
        <Dashboard
          workflows={workflows}
          onSelectWorkflow={handleSelectWorkflow}
          onDeleteWorkflow={handleDeleteWorkflow}
          onCreateWorkflow={handleCreateWorkflow}
        />
      </div>
    );
  }

  if (selectedWorkflowId && !workflow) {
    return (
      <div className="flex flex-col h-screen bg-zinc-950 font-sans select-none overflow-hidden text-font-white">
        <header className="h-16 px-6 bg-zinc-950 border-b border-zinc-900 flex items-center justify-between z-10 select-none">
          <div className="flex items-center space-x-3">
            <div className="bg-brand-green/10 p-2 rounded-lg border border-brand-green/20">
              <Cpu className="w-4 h-4 text-brand-green" />
            </div>
            <span className="text-sm font-bold text-font-white font-heading tracking-wide">
              Workflow Orchestrator
            </span>
          </div>
        </header>
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center space-y-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-green"></div>
            <span className="text-xs text-zinc-400 font-mono">Loading workflow...</span>
          </div>
        </div>
      </div>
    );
  }

  if (selectedWorkflowId && mode === "docs") {
    return (
      <div className="flex flex-col h-screen bg-zinc-950 font-sans select-none overflow-hidden text-font-white">
        <WorkflowDocs
          workflow={workflow}
          onBack={() => navigate("/")}
          onEdit={() => setMode("design")}
          onSimulate={() => setMode("execution")}
          onSelectExecution={async (executionId) => {
            refreshExecutions();
            setActiveExecutionId(executionId);
            setMode("execution");
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-zinc-950 font-sans select-none overflow-hidden text-font-white">
      {/* Top Header */}
      <Header
        mode={mode === "docs" ? "design" : mode}
        setMode={setMode as any}
        onSave={handleSaveDraft}
        onPublish={handlePublishVersion}
        validation={validation}
        workflowName={workflowName}
        workflowVersion={workflowVersion}
        onRenameWorkflow={setWorkflowName}
        onExportJSON={handleExportJSON}
        onImportJSON={handleImportJSON}
        onBackToDashboard={() => setMode("docs")}
        onDeploy={handleDeployWorkflow}
      />

      {/* Main workspace splits */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side catalog pane */}
        {mode === "design" && (
          <Sidebar nodeDefinitions={nodeDefinitions} skills={skills} />
        )}

        {/* Center Canvas panel */}
        <div className="flex-1 relative bg-zinc-950" ref={reactFlowWrapper}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={mode === "design" ? onNodesChange : undefined}
            onEdgesChange={mode === "design" ? onEdgesChange : undefined}
            onConnect={mode === "design" ? onConnect : undefined}
            onNodesDelete={onNodesDelete}
            onEdgesDelete={onEdgesDelete}
            onInit={setReactFlowInstance}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onNodeClick={(_, node) => setSelectedNodeId(node.id)}
            onReconnectStart={onReconnectStart}
            onReconnect={onReconnect}
            onReconnectEnd={onReconnectEnd}
            onPaneClick={() => setSelectedNodeId(null)}
            fitView
            nodesDraggable={mode === "design"}
            nodesConnectable={mode === "design"}
            elementsSelectable={true}
          >
            <Controls />
            <MiniMap
              nodeColor={(n) => {
                if (n.data.status === "completed") return "#10b981";
                if (n.data.status === "failed") return "#ef4444";
                if (n.data.status === "running") return "#3b82f6";
                if (n.data.status === "awaiting_approval") return "#f59e0b";
                return "#27272a";
              }}
              style={{ background: "#1e1e1e", border: "1px solid #27272a" }}
              maskColor="rgba(0,0,0,0.6)"
            />
            <Background color="#3f3f46" gap={16} size={1} />
          </ReactFlow>

          {/* Collapsible Validation Panel */}
          {validation && (validation.errors.length > 0 || validation.warnings.length > 0) && (
            <div className={`absolute bottom-4 left-4 max-w-sm w-80 rounded-2xl backdrop-blur-md shadow-2xl border flex flex-col pointer-events-auto z-20 animate-slide-in select-none text-xs font-sans ${
              validation.errors.length > 0
                ? "bg-red-950/75 border-red-800/40 text-red-200"
                : "bg-amber-950/75 border-amber-800/30 text-amber-200"
            }`}>
              {/* Header Toggle */}
              <button
                onClick={() => setIsValidationCollapsed(!isValidationCollapsed)}
                className="w-full flex items-center justify-between p-3 cursor-pointer select-none outline-none"
              >
                <div className="flex items-center space-x-2">
                  {validation.errors.length > 0 ? (
                    <AlertCircle className="w-4 h-4 text-red-500" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                  )}
                  <span className="font-semibold tracking-wide text-[10px] uppercase font-heading">
                    {validation.errors.length > 0
                      ? `Validation Failures (${validation.errors.length})`
                      : `Canvas Warnings (${validation.warnings.length})`}
                  </span>
                </div>
                {isValidationCollapsed ? (
                  <ChevronDown className="w-4 h-4 opacity-75" />
                ) : (
                  <ChevronUp className="w-4 h-4 opacity-75" />
                )}
              </button>

              {/* Expandable Body */}
              {!isValidationCollapsed && (
                <div className="px-3 pb-3 max-h-32 overflow-y-auto text-[10px] space-y-1.5 border-t border-zinc-800/10 custom-scrollbar pr-1 pt-2 leading-relaxed">
                  {validation.errors.length > 0 ? (
                    validation.errors.map((err, i) => (
                      <div key={`err-${i}`} className="text-red-300">
                        • {err.message}
                      </div>
                    ))
                  ) : (
                    validation.warnings.map((warn, i) => (
                      <div key={`warn-${i}`} className="text-amber-300">
                        • {warn.message}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Side panel splits */}
        {mode === "design" && selectedNodeId && (
          <NodePropertiesPanel
            selectedNode={selectedNode}
            nodeDefinitions={nodeDefinitions}
            onUpdateNode={handleUpdateNodeProperties}
            onDeleteNode={handleDeleteNode}
            onClose={() => setSelectedNodeId(null)}
            allStateKeys={getAllStateKeys()}
            humans={humans}
            skills={skills}
            nodes={nodes}
            edges={edges}
          />
        )}

        {mode === "design" && !selectedNodeId && (
          <StateViewerPanel stateKeys={getAllStateKeys()} mode="design" />
        )}

        {mode === "execution" && (
          <>
            <SimulationPanel
              workflowId={workflow?.id || DEFAULT_WORKFLOW_ID}
              workflowVersion={workflowVersion}
              activeExecutionId={activeExecutionId}
              setActiveExecutionId={setActiveExecutionId}
              executions={executions}
              refreshExecutions={refreshExecutions}
              nodeDefinitions={nodeDefinitions}
              currentWorkflow={serializeWorkflow(nodes, edges)}
              humans={humans}
              skills={skills}
            />
            <StateViewerPanel
              stateKeys={getAllStateKeys()}
              mode="simulation"
              stateValues={executions.find((e) => e.id === activeExecutionId)?.state || {}}
            />
          </>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<WorkflowOrchestratorApp />} />
        <Route path="/workflow/:workflowId" element={<WorkflowOrchestratorApp />} />
      </Routes>
    </HashRouter>
  );
}
