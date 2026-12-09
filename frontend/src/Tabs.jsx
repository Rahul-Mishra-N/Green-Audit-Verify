import React from "react";
import { Satellite, Send, CheckCircle2 } from "lucide-react";
import { SyndicateGraph } from "./SyndicateGraph";

const badge = (sev) => {
  if (sev === "Critical") return "bg-red-500/20 text-red-400 border-red-500/40";
  if (sev === "High") return "bg-orange-500/20 text-orange-400 border-orange-500/40";
  if (sev === "Medium") return "bg-yellow-500/20 text-yellow-400 border-yellow-500/40";
  return "bg-emerald-500/20 text-emerald-400 border-emerald-500/40";
};

export function SatelliteTab({ satResult, runSatelliteScan }) {
  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-bold text-emerald-400 flex items-center gap-2">
            <Satellite className="w-5 h-5" /> Sentinel-2 AI Satellite Encroachment Detector
          </h2>
          <button type="button" onClick={runSatelliteScan} className="bg-emerald-500 text-slate-950 font-bold px-4 py-2 rounded-lg text-sm">
            Run Joda Forest Scan
          </button>
        </div>
        {satResult && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><div className="text-xs text-slate-400 mb-1">Baseline (T-6 Months)</div><img src={satResult.before_image} alt="Before" className="w-full rounded-lg border border-slate-700" /></div>
              <div><div className="text-xs text-red-400 mb-1">Current Scan (Red = Illegal Excavation)</div><img src={satResult.after_analyzed_image} alt="After" className="w-full rounded-lg border border-red-500/50" /></div>
            </div>
            <div className="bg-red-950/30 border border-red-500/40 p-4 rounded-lg flex justify-between text-sm">
              <span>Coordinates: <b>{satResult.coordinates}</b></span>
              <span className="text-red-400 font-bold">Cleared: {satResult.forest_cleared_hectares} Ha ({satResult.alert_level})</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function AnalyticsTab({ data, patternReport, runPatternDetection }) {
  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <SyndicateGraph />
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-amber-400">AI Cross-Transaction Corruption Pattern Detection</h2>
          <button type="button" onClick={runPatternDetection} className="bg-amber-500 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs">
            Analyze Syndicate Patterns
          </button>
        </div>
        {patternReport && <pre className="whitespace-pre-wrap font-sans text-sm bg-slate-950 border border-slate-800 p-4 rounded-lg">{patternReport}</pre>}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
          <h3 className="font-semibold text-sm text-red-400">High-Risk Transporters (Predictive)</h3>
          {data.predictions.high_risk_transporters.map((t) => (
            <div key={t.name} className="bg-slate-950 p-3 rounded border border-slate-800 flex justify-between text-xs">
              <span><b>{t.name}</b> ({t.trips} trips)</span>
              <span className="text-red-400 font-bold">Avg Risk: {t.avg_risk}/100</span>
            </div>
          ))}
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
          <h3 className="font-semibold text-sm text-orange-400">High-Vulnerability Checkpoints</h3>
          {data.predictions.checkpoint_hotspots.map((c) => (
            <div key={c.checkpoint} className="bg-slate-950 p-3 rounded border border-slate-800 flex justify-between text-xs">
              <span><b>{c.checkpoint}</b> ({c.violations} violations)</span>
              <span className="text-orange-400 font-bold">Risk Index: {c.avg_risk}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WhistleblowerTab({ data, tip, setTip, submitWhistleblower, tipReceipt }) {
  return (
    <div className="p-6 max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h2 className="text-lg font-bold text-cyan-400 mb-2">Zero-Identity Citizen Reporting Portal</h2>
        <form onSubmit={submitWhistleblower} className="space-y-3 text-sm">
          <input required className="w-full bg-slate-950 border border-slate-700 rounded p-2" value={tip.location} onChange={(e) => setTip({ ...tip, location: e.target.value })} />
          <textarea required rows={4} placeholder="Describe illegal mining or pass fraud..." className="w-full bg-slate-950 border border-slate-700 rounded p-2" value={tip.description} onChange={(e) => setTip({ ...tip, description: e.target.value })} />
          <button type="submit" className="w-full bg-cyan-500 text-slate-950 font-bold py-2.5 rounded-lg flex items-center justify-center gap-2">
            <Send className="w-4 h-4" /> Submit Anonymous Tip
          </button>
        </form>
        {tipReceipt && (
          <div className="mt-4 bg-emerald-950/40 border border-emerald-500/40 p-3 rounded-lg text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Logged! Tracking ID: <b className="font-mono">{tipReceipt.tracking_id}</b> ({tipReceipt.category})
          </div>
        )}
      </div>
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-3">
        <h3 className="font-semibold text-sm">Vigilance Tip Queue</h3>
        {data.complaints.map((c) => (
          <div key={c.id} className="bg-slate-950 border border-slate-800 p-3 rounded text-xs space-y-1">
            <div className="flex justify-between"><span className="font-mono text-cyan-400 font-bold">{c.tracking_id}</span><span className={`px-2 py-0.5 rounded border ${badge(c.ai_severity)}`}>{c.ai_severity}</span></div>
            <div className="font-semibold">{c.category} - {c.location}</div>
            <p className="text-slate-400">{c.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

