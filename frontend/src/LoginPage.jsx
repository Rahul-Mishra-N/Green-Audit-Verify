import React, { useState } from "react";
import { ShieldAlert, Lock, Eye, ArrowRight, UserCheck, KeyRound } from "lucide-react";

const ROLE_CREDENTIALS = {
  "District Mining Officer (DMO) - Keonjhar": {
    id: "DMO-KEONJHAR-01",
    pass: "dmo@2026",
  },
  "Flying Squad Vigilance Inspector": {
    id: "VIG-SQUAD-02",
    pass: "vig@2026",
  },
  "Checkpost Weighbridge Auditor (i3MS)": {
    id: "I3MS-AUDIT-03",
    pass: "i3ms@2026",
  },
};

export function LoginPage({ onLoginSuccess, onOpenAnonymous }) {
  const [officerId, setOfficerId] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("District Mining Officer (DMO) - Keonjhar");
  const [error, setError] = useState("");

  const handleLogin = (e) => {
    e.preventDefault();
    const cleanId = officerId.trim().toUpperCase();
    const expected = ROLE_CREDENTIALS[role];

    if (!expected || cleanId !== expected.id || password !== expected.pass) {
      setError(`Access Denied: Invalid Officer ID or Passcode for ${role}.`);
      return;
    }

    setError("");
    onLoginSuccess({ officerId: cleanId, role });
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full space-y-5">
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl">
            <ShieldAlert className="w-9 h-9 text-emerald-400" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            GREEN-AUDIT <span className="text-emerald-400">VERIFY</span>
          </h1>
          <p className="text-xs text-slate-400">
            Directorate of Mines, Odisha &bull; Vigilance &amp; Anti-Corruption Portal
          </p>
        </div>

        {/* Public Zero-Login Citizen Whistleblower Banner */}
        <div className="bg-cyan-950/30 border border-cyan-500/40 rounded-xl p-4 flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
              <Eye className="w-4 h-4" /> Public Citizen Whistleblower Portal
            </div>
            <p className="text-[11px] text-slate-300">
              Report illegal mining or overloaded trucks with <b>zero login or IP tracking</b>.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAnonymous}
            className="shrink-0 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs px-3.5 py-2 rounded-lg flex items-center gap-1 transition"
          >
            Report Now <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Officer Login Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400" /> Vigilance Officer Sign-In
            </h2>
          </div>

          <form onSubmit={handleLogin} autoComplete="off" className="space-y-3 text-sm">
            <div>
              <label className="text-xs text-slate-400">Officer Jurisdiction Role</label>
              <select
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 mt-1 text-xs text-slate-100"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value);
                  setError("");
                }}
              >
                <option>District Mining Officer (DMO) - Keonjhar</option>
                <option>Flying Squad Vigilance Inspector</option>
                <option>Checkpost Weighbridge Auditor (i3MS)</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-400">Government Officer ID</label>
              <div className="relative mt-1">
                <UserCheck className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  required
                  type="text"
                  name="officer_badge_code"
                  autoComplete="off"
                  placeholder="Enter Officer ID"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-100"
                  value={officerId}
                  onChange={(e) => setOfficerId(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400">Security Passcode</label>
              <div className="relative mt-1">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  required
                  type="password"
                  name="officer_secret_pin"
                  autoComplete="new-password"
                  placeholder="Enter Security Passcode"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-100"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            {error && (
              <div className="text-xs text-red-400 bg-red-950/40 border border-red-500/40 p-2.5 rounded-lg">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 rounded-lg transition text-xs uppercase tracking-wider"
            >
              Authenticate &amp; Enter Command Center
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
