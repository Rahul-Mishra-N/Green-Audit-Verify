import React, { useEffect, useState } from "react";
import axios from "axios";
import { Network, AlertOctagon } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.VITE_API_URL || "https://green-audit-verify.onrender.com") + "";

export function SyndicateGraph() {
  const [graph, setGraph] = useState({ nodes: [], edges: [] });
  const [selectedNode, setSelectedNode] = useState(null);

  useEffect(() => {
    axios.get(API_URL + "/syndicate-graph").then((res) => setGraph(res.data)).catch(console.error);
  }, []);

  const transporters = graph.nodes.filter((n) => n.type === "transporter");
  const vehicles = graph.nodes.filter((n) => n.type === "vehicle");
  const checkpoints = graph.nodes.filter((n) => n.type === "checkpoint");

  // Assign deterministic X/Y coordinates across 3 columns
  const coords = {};
  transporters.forEach((n, i) => {
    coords[n.id] = { x: 140, y: 70 + i * (320 / Math.max(transporters.length, 1)) };
  });
  vehicles.forEach((n, i) => {
    coords[n.id] = { x: 430, y: 55 + i * (340 / Math.max(vehicles.length, 1)) };
  });
  checkpoints.forEach((n, i) => {
    coords[n.id] = { x: 720, y: 65 + i * (330 / Math.max(checkpoints.length, 1)) };
  });

  const isConnected = (nodeId) => {
    if (!selectedNode) return true;
    if (selectedNode.id === nodeId) return true;
    return graph.edges.some(
      (e) =>
        (e.source === selectedNode.id && e.target === nodeId) ||
        (e.target === selectedNode.id && e.source === nodeId)
    );
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-purple-400 flex items-center gap-2">
            <Network className="w-5 h-5" /> Anti-Corruption Syndicate Network Graph
          </h2>
          <p className="text-xs text-slate-400">
            Click any Transporter, Truck, or Checkpost node to isolate collusion links (Red edges = High/Critical fraud).
          </p>
        </div>
        {selectedNode && (
          <button
            type="button"
            onClick={() => setSelectedNode(null)}
            className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-slate-200"
          >
            Reset Highlight
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-9 bg-slate-950 border border-slate-800 rounded-xl overflow-x-auto">
          <svg viewBox="0 0 860 420" className="w-full h-[380px]">
            {/* Column Headers */}
            <text x="140" y="25" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="bold">TRANSPORTER ENTITIES</text>
            <text x="430" y="25" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="bold">REGISTERED TRUCKS</text>
            <text x="720" y="25" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="bold">ODISHA CHECKPOSTS</text>

            {/* Edges */}
            {graph.edges.map((e, idx) => {
              const p1 = coords[e.source];
              const p2 = coords[e.target];
              if (!p1 || !p2) return null;
              const active = !selectedNode || e.source === selectedNode.id || e.target === selectedNode.id;
              const isHighRisk = e.risk >= 65;
              return (
                <line
                  key={idx}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={isHighRisk ? "#ef4444" : "#10b981"}
                  strokeWidth={isHighRisk ? 2.5 : 1.5}
                  strokeDasharray={isHighRisk ? "5,3" : "none"}
                  opacity={active ? 0.85 : 0.12}
                />
              );
            })}

            {/* Nodes */}
            {graph.nodes.map((n) => {
              const pos = coords[n.id];
              if (!pos) return null;
              const active = isConnected(n.id);
              const color = n.max_risk >= 75 ? "#ef4444" : n.max_risk >= 50 ? "#f59e0b" : "#10b981";
              return (
                <g
                  key={n.id}
                  onClick={() => setSelectedNode(n)}
                  style={{ cursor: "pointer", opacity: active ? 1 : 0.25 }}
                >
                  <circle cx={pos.x} cy={pos.y} r={16} fill="#0f172a" stroke={color} strokeWidth={3} />
                  <circle cx={pos.x} cy={pos.y} r={6} fill={color} />
                  <text x={pos.x} y={pos.y + 28} textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="600">
                    {n.label.length > 22 ? n.label.slice(0, 20) + "..." : n.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="lg:col-span-3 bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs space-y-3">
          <div className="font-bold text-slate-300 uppercase flex items-center gap-1.5">
            <AlertOctagon className="w-4 h-4 text-red-400" /> Node Forensics
          </div>
          {selectedNode ? (
            <div className="space-y-2">
              <div className="text-sm font-bold text-white">{selectedNode.label}</div>
              <div className="text-slate-400 capitalize">Entity Type: <b>{selectedNode.type}</b></div>
              <div className="text-slate-400">Peak Risk Score: <b className="text-red-400">{selectedNode.max_risk}/100</b></div>
              <div className="text-slate-400">Linked Royalty Leakage: <b className="text-amber-400">INR {selectedNode.leakage.toLocaleString("en-IN")}</b></div>
            </div>
          ) : (
            <p className="text-slate-400 leading-relaxed">
              Select any node on the graph (such as <b>Utkal Bulk Carriers</b> or <b>Barbil Checkpost</b>) to inspect linked vehicles and total royalty exposure.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
