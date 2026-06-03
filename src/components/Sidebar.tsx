import React, { useState } from "react";
import { Wallet, Brain, Shield, UserCheck, Layers, Activity, Search, Cpu } from "lucide-react";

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

export const Sidebar: React.FC<SidebarProps> = ({ nodeDefinitions, skills }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [hoveredNode, setHoveredNode] = useState<{ node: NodeDefinition; top: number } | null>(null);


  // Group node definitions by category
  const categories = Array.from(new Set(nodeDefinitions.map((d) => d.metadata.category || "General")));

  const onDragStart = (event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData("application/reactflow", nodeType);
    event.dataTransfer.effectAllowed = "move";
  };

  const getIcon = (category: string) => {
    switch (category) {
      case "Banking":
        return <Wallet className="w-4 h-4 text-emerald-400" />;
      case "AI":
        return <Brain className="w-4 h-4 text-violet-400" />;
      case "Compliance":
        return <Shield className="w-4 h-4 text-amber-400" />;
      case "Human Review":
        return <UserCheck className="w-4 h-4 text-sky-400" />;
      case "Work Nodes":
        return <Cpu className="w-4 h-4 text-violet-400" />;
      default:
        return <Layers className="w-4 h-4 text-zinc-400" />;
    }
  };

  const filteredNodes = nodeDefinitions.filter((node) => {
    const matchesSearch =
      node.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      node.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  return (
    <aside className="w-72 bg-zinc-900 border-r border-zinc-800 flex flex-col h-full select-none">
      <div className="p-4 border-b border-zinc-800">
        <h3 className="text-sm font-heading font-semibold text-font-white tracking-wider uppercase mb-3 flex items-center space-x-2">
          <Activity className="w-4 h-4 text-brand-green" />
          <span>Nodes Catalog</span>
        </h3>
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search canvas nodes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-zinc-950 text-xs text-font-white border border-zinc-800 hover:border-zinc-700 focus:border-brand-green/70 rounded-lg pl-9 pr-3 py-2.5 focus:outline-none transition-all placeholder:text-zinc-600"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        <p className="text-[11px] text-zinc-500 leading-relaxed bg-zinc-950/40 p-2.5 rounded-lg border border-zinc-800/40 mb-2">
          💡 Drag nodes onto the graph canvas to connect them and configure state data flow pipelines.
        </p>

        {categories.map((category) => {
          const categoryNodes = filteredNodes.filter((node) => node.metadata.category === category);
          if (categoryNodes.length === 0) return null;

          return (
            <div key={category} className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-400 px-1 py-1">
                <span className="flex items-center space-x-2">
                  {getIcon(category)}
                  <span>{category}</span>
                </span>
                <span className="bg-zinc-800 text-[10px] px-1.5 py-0.5 rounded text-zinc-400 font-mono">
                  {categoryNodes.length}
                </span>
              </div>

              <div className="grid gap-2">
                {categoryNodes.map((node) => {
                  return (
                    <div
                      key={node.id}
                      className="group relative bg-zinc-950/50 hover:bg-zinc-800/70 border border-zinc-800 hover:border-zinc-700/80 rounded-xl p-3 cursor-grab active:cursor-grabbing transition-all select-none duration-250 hover:scale-[1.01]"
                      onDragStart={(event) => onDragStart(event, node.id)}
                      onMouseEnter={(event) => {
                        const rect = event.currentTarget.getBoundingClientRect();
                        setHoveredNode({ node, top: rect.top });
                      }}
                      onMouseLeave={() => setHoveredNode(null)}
                      draggable
                    >
                      <div className="flex items-start justify-between">
                        <h4 className="text-xs font-semibold text-font-white group-hover:text-brand-green transition-colors">
                          {node.name}
                        </h4>
                        <span className="text-[10px] text-zinc-500 bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded capitalize">
                          {node.executionMode}
                        </span>
                      </div>
                      
                      <p className="text-[10px] text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                        {node.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Info Tooltip Hover Card - rendered outside scrolling overflow div */}
      {hoveredNode && (() => {
        const nodeSkills = hoveredNode.node.implementedSkills.map(sId => 
          skills.find(s => s.agent_skill_id === sId)
        ).filter(Boolean);

        return (
          <div 
            style={{ top: `${hoveredNode.top}px` }}
            className="pointer-events-none fixed left-[288px] ml-3 w-80 bg-zinc-900 border border-zinc-800 rounded-xl p-4 shadow-2xl z-50 flex flex-col space-y-3 font-sans animate-slide-in"
          >
            <div className="border-b border-zinc-800 pb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-font-white font-heading">{hoveredNode.node.name}</span>
              <span className="text-[9px] bg-zinc-950 border border-zinc-800 text-brand-green px-2 py-0.5 rounded font-mono uppercase">
                ID: {hoveredNode.node.id}
              </span>
            </div>

            <p className="text-[11px] text-zinc-400 leading-relaxed">
              {hoveredNode.node.description}
            </p>

            {/* Implemented Skill Specs */}
            {nodeSkills.length > 0 && (
              <div className="space-y-1 bg-zinc-950/70 p-2.5 rounded-lg border border-zinc-800/60">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
                  🛡️ Implemented Skill
                </span>
                {nodeSkills.map((sk: any) => (
                  <div key={sk.agent_skill_id} className="text-[10px] text-zinc-300 space-y-1">
                    <div className="font-semibold text-font-white">{sk.name}</div>
                    {sk.aiRequirements && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {Object.entries(sk.aiRequirements).map(([k, v]) => (
                          <span key={k} className="text-[9px] bg-violet-950/40 text-violet-400 border border-violet-850 px-1.5 py-0.2 rounded font-mono">
                            {k}: {v as string}
                          </span>
                        ))}
                      </div>
                    )}
                    {sk.verificationRequirement?.required && (
                      <div className="text-[9px] bg-sky-950/40 text-sky-400 border border-sky-850 p-1.5 rounded mt-1.5">
                        ⚠️ Required Sign-off: {sk.verificationRequirement.requiredSkills.join(", ")}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Inputs/Outputs Mappings schemas */}
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <div className="bg-zinc-950/30 p-2 rounded border border-zinc-850">
                <span className="text-zinc-500 font-bold block mb-1">Input Parameters</span>
                {Object.keys(hoveredNode.node.inputSchema?.properties || {}).map((k) => (
                  <div key={k} className="text-zinc-400 font-mono text-[9px] overflow-hidden text-ellipsis">
                    • {k}
                  </div>
                ))}
              </div>
              <div className="bg-zinc-950/30 p-2 rounded border border-zinc-850">
                <span className="text-zinc-500 font-bold block mb-1">Output Parameters</span>
                {Object.keys(hoveredNode.node.outputSchema?.properties || {}).map((k) => (
                  <div key={k} className="text-zinc-400 font-mono text-[9px] overflow-hidden text-ellipsis">
                    • {k}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}
    </aside>
  );
};
