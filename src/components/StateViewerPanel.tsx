import React from "react";
import { Database, Eye } from "lucide-react";

interface StateViewerPanelProps {
  stateKeys: string[];
  mode: "design" | "simulation";
  stateValues?: Record<string, any>;
}

export const StateViewerPanel: React.FC<StateViewerPanelProps> = ({
  stateKeys,
  mode,
  stateValues = {},
}) => {
  return (
    <aside className="w-80 bg-zinc-900 border-l border-zinc-800 flex flex-col h-full select-none shadow-2xl z-10">
      {/* Header */}
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
        <h3 className="text-sm font-heading font-semibold text-font-white tracking-wider uppercase flex items-center space-x-2">
          <Database className="w-4 h-4 text-brand-green" />
          <span>{mode === "design" ? "State Keys" : "State Values"}</span>
        </h3>
        <div className="text-[9px] text-zinc-500 font-mono">
          {stateKeys.length} {mode === "design" ? "keys" : "entries"}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {mode === "design" ? (
          <>
            <div className="text-[10px] text-zinc-400 leading-relaxed mb-4">
              These are all the state keys used in your workflow. Keys are written by node outputs and read by node inputs.
            </div>

            {stateKeys.length === 0 ? (
              <div className="text-center py-8">
                <Database className="w-8 h-8 text-zinc-700 mx-auto mb-2" />
                <p className="text-xs text-zinc-500">No state keys defined yet</p>
                <p className="text-[10px] text-zinc-600 mt-1">
                  Add nodes and configure their input/output mappings to populate this list
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {stateKeys.map((key) => (
                  <div
                    key={key}
                    className="bg-zinc-950 p-2.5 rounded-lg border border-zinc-800/50 hover:border-zinc-700 transition-colors"
                  >
                    <div className="flex items-center space-x-2">
                      <Eye className="w-3 h-3 text-zinc-500" />
                      <span className="text-xs font-mono text-zinc-300">{key}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="text-[10px] text-zinc-400 leading-relaxed mb-4">
              Current state values from the active workflow execution.
            </div>

            {Object.keys(stateValues).length === 0 ? (
              <div className="text-center py-8">
                <Database className="w-8 h-8 text-zinc-700 mx-auto mb-2" />
                <p className="text-xs text-zinc-500">No state values yet</p>
                <p className="text-[10px] text-zinc-600 mt-1">
                  Start a workflow execution to see state values populate
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {Object.entries(stateValues).map(([key, value]) => (
                  <div
                    key={key}
                    className="bg-zinc-950 p-2.5 rounded-lg border border-zinc-800/50 hover:border-zinc-700 transition-colors"
                  >
                    <div className="flex items-center space-x-2 mb-1">
                      <Eye className="w-3 h-3 text-brand-green" />
                      <span className="text-xs font-mono text-zinc-300">{key}</span>
                    </div>
                    <div className="text-[10px] text-zinc-500 font-mono pl-5 break-all">
                      {typeof value === "object" ? JSON.stringify(value) : String(value)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
