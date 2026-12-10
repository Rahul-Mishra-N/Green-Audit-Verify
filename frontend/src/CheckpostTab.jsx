import React from "react";
import { Truck, Mic, FileDown, Sparkles } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.VITE_API_URL || "https://green-audit-verify.onrender.com") + "";

const badge = (sev) => {
  if (sev === "Critical") return "bg-red-500/20 text-red-400 border-red-500/40";
  if (sev === "High") return "bg-orange-500/20 text-orange-400 border-orange-500/40";
  if (sev === "Medium") return "bg-yellow-500/20 text-yellow-400 border-yellow-500/40";
  return "bg-emerald-500/20 text-emerald-400 border-emerald-500/40";
};

export function CheckpostTab({
  data, form, setForm, applyPreset, handleVerifySubmit, handleCvUpload,
  cvResult, startVoiceListening, listening, voiceQuery, setVoiceQuery,
  executeVoiceQuery, voiceAnswer, selectedTx, loadingAi, aiReport, inspectRow
}) {
  return (
    <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <h2 className="font-semibold text-emerald-400 flex items-center gap-2">
          <Truck className="w-5 h-5" /> Smart Checkpost &amp; Weighbridge
        </h2>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => applyPreset("overload")} className="text-xs bg-amber-500/20 text-amber-300 px-2.5 py-1 rounded">
            Preset: +15T Overload
          </button>
          <button type="button" onClick={() => applyPreset("teleport")} className="text-xs bg-red-500/20 text-red-300 px-2.5 py-1 rounded">
            Preset: Joda to Talcher Clone
          </button>
          <button type="button" onClick={() => applyPreset("duplicate")} className="text-xs bg-purple-500/20 text-purple-300 px-2.5 py-1 rounded">
            Preset: Duplicate Pass
          </button>
        </div>

        <form onSubmit={handleVerifySubmit} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400">Pass ID</label>
              <input className="w-full bg-slate-950 border border-slate-700 rounded p-2 mt-1" value={form.pass_id} onChange={(e) => setForm({ ...form, pass_id: e.target.value })} />
            </div>
            <div>
              <label className="text-xs text-slate-400">Vehicle Reg</label>
              <input className="w-full bg-slate-950 border border-slate-700 rounded p-2 mt-1" value={form.vehicle_reg} onChange={(e) => setForm({ ...form, vehicle_reg: e.target.value })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400">Checkpoint</label>
              <select className="w-full bg-slate-950 border border-slate-700 rounded p-2 mt-1" value={form.checkpoint} onChange={(e) => setForm({ ...form, checkpoint: e.target.value })}>
                {data.checkpoints.map((cp) => <option key={cp} value={cp}>{cp}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400">Mineral</label>
              <select className="w-full bg-slate-950 border border-slate-700 rounded p-2 mt-1" value={form.mineral} onChange={(e) => setForm({ ...form, mineral: e.target.value })}>
                <option value="Iron Ore">Iron Ore</option>
                <option value="Chromite">Chromite</option>
                <option value="Coal">Coal</option>
                <option value="Manganese">Manganese</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-slate-400">Declared (T)</label>
              <input type="number" className="w-full bg-slate-950 border border-slate-700 rounded p-2 mt-1" value={form.declared_tonnes} onChange={(e) => setForm({ ...form, declared_tonnes: e.target.value })} />
            </div>
            <div>
              <label className="text-xs text-slate-400">Actual (T)</label>
              <input type="number" className="w-full bg-slate-950 border border-slate-700 rounded p-2 mt-1" value={form.actual_tonnes} onChange={(e) => setForm({ ...form, actual_tonnes: e.target.value })} />
            </div>
            <div>
              <label className="text-xs text-slate-400">Permit</label>
              <select className="w-full bg-slate-950 border border-slate-700 rounded p-2 mt-1" value={form.permit_status} onChange={(e) => setForm({ ...form, permit_status: e.target.value })}>
                <option value="Valid">Valid</option>
                <option value="Expired">Expired</option>
                <option value="Invalid">Invalid</option>
              </select>
            </div>
          </div>

          <div className="bg-slate-950 border border-dashed border-slate-700 rounded-lg p-3">
            <label className="text-xs text-cyan-400 block mb-1">Optional: Upload Truck Camera Photo (OpenCV Load Estimation)</label>
            <input type="file" accept="image/*" onChange={handleCvUpload} className="text-xs text-slate-400" />
            {cvResult && (
              <div className="mt-2 flex items-center gap-3">
                <img src={cvResult.annotated_image} alt="CV" className="w-24 h-16 object-cover rounded" />
                <div className="text-xs text-cyan-300 font-bold">
                  CV Est: {cvResult.cv_estimated_tonnes}T ({cvResult.heap_fill_percentage}% Fill)
                </div>
              </div>
            )}
          </div>

          <button type="submit" className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 rounded-lg">
            Verify Pass &amp; Run AI Audit
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 space-y-6">
        <div className="bg-slate-900 border border-purple-500/30 rounded-xl p-4 space-y-3 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-purple-400">
              <Mic className="w-4 h-4" /> Voice AI Investigation Assistant
              {listening && (
                <span className="text-[10px] bg-red-500/20 border border-red-500/40 text-red-300 px-2 py-0.5 rounded-full animate-pulse">
                  LIVE MIC
                </span>
              )}
            </div>
            {voiceAnswer && (
              <button
                type="button"
                onClick={() => {
                  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
                }}
                className="text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-md border border-slate-700 transition"
              >
                Stop Audio
              </button>
            )}
          </div>

          {/* Quick-Tap Voice Query Chips */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: "Briefing Summary", q: "Give me a vigilance briefing summary" },
              { label: "Worst Offender Truck", q: "Which vehicle has the highest risk score?" },
              { label: "Syndicate Transporter", q: "Which transporter has the highest leakage?" },
              { label: "Latest Citizen Tip", q: "What is the latest citizen whistleblower tip?" },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  setVoiceQuery(chip.q);
                  executeVoiceQuery(chip.q);
                }}
                className="text-[11px] bg-purple-500/10 hover:bg-purple-500/25 border border-purple-500/30 text-purple-200 px-2.5 py-1 rounded-full transition"
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={startVoiceListening}
              className={"px-3.5 py-2 rounded-lg text-xs font-bold transition " + (listening ? "bg-red-500 text-white animate-pulse" : "bg-purple-600 hover:bg-purple-500 text-white")}
            >
              {listening ? "Listening..." : "Speak"}
            </button>
            <input
              placeholder='Ask: "Which vehicle has the highest fraud score?"'
              className="flex-1 bg-slate-950 border border-slate-700 focus:border-purple-500 outline-none rounded-lg px-3 py-2 text-xs text-slate-100"
              value={voiceQuery}
              onChange={(e) => setVoiceQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  executeVoiceQuery();
                }
              }}
            />
            <button
              type="button"
              onClick={() => executeVoiceQuery()}
              className="bg-purple-600/20 hover:bg-purple-600/40 border border-purple-500/40 text-purple-200 px-3.5 py-2 rounded-lg text-xs font-semibold transition"
            >
              Ask AI
            </button>
          </div>

          {voiceAnswer && (
            <div className="bg-purple-950/30 border border-purple-500/30 rounded-lg p-3 text-xs text-purple-100 leading-relaxed">
              {voiceAnswer}
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-12 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
        <h3 className="font-semibold text-sm mb-3">Live Tamper-Evident Transit Log (Click row to investigate)</h3>
        {data.logs.map((l) => (
          <div key={l.id} onClick={() => inspectRow(l.id)} className="grid grid-cols-2 md:grid-cols-7 gap-2 items-center bg-slate-950/70 hover:bg-slate-800/70 border border-slate-800/80 p-3 rounded-lg text-xs cursor-pointer transition">
            <div className="font-mono text-emerald-400 font-semibold">{l.pass_id}</div>
            <div className="font-bold">{l.vehicle_reg}</div>
            <div className="text-slate-300">{l.checkpoint} ({l.mineral})</div>
            <div>{l.declared_tonnes}T / <b>{l.actual_tonnes}T</b></div>
            <div className="text-amber-400 font-semibold">INR {l.royalty_leakage.toLocaleString("en-IN")}</div>
            <div><span className={"px-2 py-0.5 rounded border font-bold " + badge(l.severity)}>{l.risk_score} {l.severity}</span></div>
<div className="text-slate-300 truncate">{l.flags}</div></div>))}</div></div>);}
