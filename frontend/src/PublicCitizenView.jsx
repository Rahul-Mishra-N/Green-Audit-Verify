import React, { useState } from "react";
import axios from "axios";
import { ShieldAlert, Eye, Send, CheckCircle2, LogIn } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.VITE_API_URL || "https://green-audit-verify.onrender.com") + "";

export function PublicCitizenView({ onBackToLogin }) {
  const [tip, setTip] = useState({ location: "Joda-Barbil Forest Corridor", description: "" });
  const [receipt, setReceipt] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const submitTip = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await axios.post(API_URL + "/whistleblower", tip);
      setReceipt(res.data);
      setTip({ ...tip, description: "" });
    } catch (err) {
      alert("Ensure backend server is running on port 8000.");
    }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 font-sans">
      <header className="border-b border-slate-800 bg-slate-900/90 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="w-6 h-6 text-cyan-400" />
          <div>
            <h1 className="text-base font-bold text-white">
              GREEN-AUDIT <span className="text-cyan-400">CITIZEN VIGILANCE</span>
            </h1>
            <p className="text-[11px] text-slate-400">Public Anonymous Reporting &bull; Zero-Identity Protection</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onBackToLogin}
          className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold text-emerald-300"
        >
          <LogIn className="w-3.5 h-3.5" /> Officer Login
        </button>
      </header>

      <div className="max-w-xl mx-auto p-6 pt-10 space-y-6">
        <div className="bg-slate-900 border border-cyan-500/30 rounded-2xl p-6 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 text-cyan-400 font-bold text-lg">
            <Eye className="w-5 h-5" /> Report Illegal Mining Anonymously
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            No account, phone number, Aadhaar, or IP address is collected. Your report is encrypted and triaged directly by AI to the Odisha Flying Squad.
          </p>

          <form onSubmit={submitTip} className="space-y-4 text-sm">
            <div>
              <label className="text-xs text-slate-400">Location / Mining Sector / Checkpost</label>
              <input
                required
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 mt-1 text-xs"
                value={tip.location}
                onChange={(e) => setTip({ ...tip, location: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs text-slate-400">Incident Details</label>
              <textarea
                required
                rows={4}
                placeholder="Describe unregistered trucks, night excavation, forest clearing, or overloaded vehicles..."
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 mt-1 text-xs"
                value={tip.description}
                onChange={(e) => setTip({ ...tip, description: e.target.value })}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold py-2.5 rounded-lg flex items-center justify-center gap-2 text-xs uppercase tracking-wider"
            >
              <Send className="w-4 h-4" /> {submitting ? "Encrypting & Sending..." : "Submit Anonymous Tip"}
            </button>
          </form>

          {receipt && (
            <div className="bg-emerald-950/40 border border-emerald-500/40 p-4 rounded-xl text-xs space-y-1.5">
              <div className="text-emerald-400 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Report Submitted Safely!
              </div>
              <div>Save your Anonymous Tracking ID: <b className="font-mono text-white">{receipt.tracking_id}</b></div>
              <div>AI Triage Classification: <b>{receipt.category}</b> ({receipt.severity} Priority)</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
