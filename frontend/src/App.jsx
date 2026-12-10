import React, { useState, useEffect } from "react";
import axios from "axios";
import { ShieldAlert, Truck, Satellite, Eye, Lock, BarChart3, LogOut } from "lucide-react";
import { CheckpostTab } from "./CheckpostTab";
import { SatelliteTab, AnalyticsTab, WhistleblowerTab } from "./Tabs";
import { MiningMapTab } from "./MiningMapTab";
import { LoginPage } from "./LoginPage";
import { PublicCitizenView } from "./PublicCitizenView";

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.VITE_API_URL || "https://green-audit-verify.onrender.com") + "";

export default function App() {
  const [user, setUser] = useState(null);
  const [publicMode, setPublicMode] = useState(false);

  const [tab, setTab] = useState("command");
  const [data, setData] = useState(null);
  const [selectedTx, setSelectedTx] = useState(null);
  const [aiReport, setAiReport] = useState("");
  const [loadingAi, setLoadingAi] = useState(false);
  const [form, setForm] = useState({
    pass_id: "OD-ETP-9010", vehicle_reg: "OD02AB1234", transporter: "Kalinga Minerals Logistics",
    mineral: "Iron Ore", declared_tonnes: 20, actual_tonnes: 35, checkpoint: "Joda Gate", permit_status: "Valid",
  });
  const [cvResult, setCvResult] = useState(null);
  const [satResult, setSatResult] = useState(null);
  const [patternReport, setPatternReport] = useState("");
  const [voiceQuery, setVoiceQuery] = useState("");
  const [voiceAnswer, setVoiceAnswer] = useState("");
  const [listening, setListening] = useState(false);
  const [tip, setTip] = useState({ location: "Joda-Barbil Forest Corridor", description: "" });
  const [tipReceipt, setTipReceipt] = useState(null);

  const fetchDashboard = async () => {
    try { const res = await axios.get(API_URL + "/dashboard"); setData(res.data); } catch (e) { console.error(e); }
  };

  useEffect(() => {
    if (user) fetchDashboard();
  }, [user]);

  if (!user && publicMode) {
    return <PublicCitizenView onBackToLogin={() => setPublicMode(false)} />;
  }

  if (!user) {
    return (
      <LoginPage
        onLoginSuccess={(u) => setUser(u)}
        onOpenAnonymous={() => setPublicMode(true)}
      />
    );
  }

  const applyPreset = (type) => {
    const randId = "OD-ETP-" + Math.floor(1000 + Math.random() * 9000);
    if (type === "overload") setForm({ ...form, pass_id: randId, vehicle_reg: "OD02AB1234", transporter: "Utkal Bulk Carriers", declared_tonnes: 20, actual_tonnes: 35, checkpoint: "Joda Gate", permit_status: "Valid" });
    if (type === "teleport") setForm({ ...form, pass_id: randId, vehicle_reg: "OD02AB1234", transporter: "Utkal Bulk Carriers", declared_tonnes: 20, actual_tonnes: 20, checkpoint: "Talcher Gate", permit_status: "Valid" });
    if (type === "duplicate") setForm({ ...form, pass_id: "OD-ETP-9001", vehicle_reg: "OD09X9911", transporter: "Mahanadi Coal Movers", declared_tonnes: 20, actual_tonnes: 22, checkpoint: "Barbil Checkpost", permit_status: "Valid" });
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    setLoadingAi(true);
    const res = await axios.post(API_URL + "/verify-transit", form);
    setSelectedTx(res.data.transaction);
    setAiReport(res.data.ai_investigation);
    setLoadingAi(false);
    fetchDashboard();
  };

  const inspectRow = async (id) => {
    setLoadingAi(true);
    const res = await axios.get(API_URL + "/investigate/" + id);
    setSelectedTx(res.data.transaction);
    setAiReport(res.data.ai_investigation);
    setLoadingAi(false);
  };

  const handleCvUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("declared_tonnes", form.declared_tonnes);
    const res = await axios.post(API_URL + "/cv-estimate-load", fd);
    setCvResult(res.data);
    setForm({ ...form, actual_tonnes: res.data.cv_estimated_tonnes });
  };

  const runSatelliteScan = async () => { const res = await axios.post(API_URL + "/satellite-scan"); setSatResult(res.data); };
  const runPatternDetection = async () => { const res = await axios.get(API_URL + "/patterns"); setPatternReport(res.data.pattern_report); };

  const startVoiceListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return alert("Use Chrome or Edge for mic input, or type below.");
    const rec = new SR();
    rec.lang = "en-IN";
    setListening(true);
    rec.onresult = async (ev) => {
      const text = ev.results[0][0].transcript;
      setVoiceQuery(text);
      setListening(false);
      await executeVoiceQuery(text);
    };
    rec.onerror = () => setListening(false);
    rec.start();
  };

  const executeVoiceQuery = async (q) => {
    const queryText = q || voiceQuery;
    if (!queryText) return;
    const res = await axios.post(API_URL + "/voice-query", { query: queryText });
    setVoiceAnswer(res.data.answer);
    if ("speechSynthesis" in window) window.speechSynthesis.speak(new SpeechSynthesisUtterance(res.data.answer));
  };

  const submitWhistleblower = async (e) => {
    e.preventDefault();
    const res = await axios.post(API_URL + "/whistleblower", tip);
    setTipReceipt(res.data);
    setTip({ ...tip, description: "" });
    fetchDashboard();
  };

  if (!data) return <div className="p-10 text-emerald-400">Loading Odisha Mining Vigilance Grid...</div>;

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 font-sans pb-12">
      <header className="border-b border-slate-800 bg-slate-900/90 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl"><ShieldAlert className="w-7 h-7 text-emerald-400" /></div>
          <div>
            <h1 className="text-xl font-bold text-white">GREEN-AUDIT <span className="text-emerald-400">VERIFY</span></h1>
            <p className="text-xs text-slate-400">{user.role} &bull; ID: {user.officerId}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-950 border border-emerald-500/30 px-3.5 py-1.5 rounded-full text-xs">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>SHA-256: <b className="text-emerald-400">{data.kpis.ledger_valid ? data.kpis.ledger_blocks + " Blocks" : "TAMPERED"}</b></span>
          </div>
          <button
            type="button"
            onClick={() => { setUser(null); setPublicMode(false); }}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-red-500/20 hover:text-red-300 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-semibold"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 px-6 pt-6">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl"><div className="text-xs text-slate-400">TOTAL SCANS</div><div className="text-2xl font-bold mt-1">{data.kpis.total_inspections}</div></div>
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl"><div className="text-xs text-slate-400">HIGH / CRITICAL ALERTS</div><div className="text-2xl font-bold text-red-400 mt-1">{data.kpis.critical_alerts}</div></div>
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl"><div className="text-xs text-slate-400">ROYALTY LEAKAGE</div><div className="text-2xl font-bold text-amber-400 mt-1">INR {data.kpis.total_royalty_leakage.toLocaleString("en-IN")}</div></div>
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl"><div className="text-xs text-slate-400">CITIZEN TIPS</div><div className="text-2xl font-bold text-cyan-400 mt-1">{data.complaints.length}</div></div>
      </div>

      <div className="flex flex-wrap gap-2 px-6 pt-6 border-b border-slate-800 pb-4">
        {[
          { id: "command", label: "01. Checkpost & AI Investigator", Icon: Truck },
          { id: "satellite", label: "02. Satellite Illegal Mining", Icon: Satellite },
          { id: "analytics", label: "03. Corruption Patterns & Risk", Icon: BarChart3 },
          { id: "whistleblower", label: "04. Citizen Tip Queue", Icon: Eye },
          { id: "map", label: "05. Live Odisha Route Map", Icon: Satellite },
        ].map(({ id, label, Icon }) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={"flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium " + (tab === id ? "bg-emerald-500 text-slate-950 font-bold" : "bg-slate-900 text-slate-300")}>
            <Icon className="w-4 h-4" />{label}
          </button>
        ))}
      </div>

      {tab === "command" && (
        <CheckpostTab
          data={data} form={form} setForm={setForm} applyPreset={applyPreset}
          handleVerifySubmit={handleVerifySubmit} handleCvUpload={handleCvUpload}
          cvResult={cvResult} startVoiceListening={startVoiceListening} listening={listening}
          voiceQuery={voiceQuery} setVoiceQuery={setVoiceQuery} executeVoiceQuery={executeVoiceQuery}
          voiceAnswer={voiceAnswer} selectedTx={selectedTx} loadingAi={loadingAi}
          aiReport={aiReport} inspectRow={inspectRow}
        />
      )}
      {tab === "satellite" && <SatelliteTab satResult={satResult} runSatelliteScan={runSatelliteScan} />}
      {tab === "analytics" && <AnalyticsTab data={data} patternReport={patternReport} runPatternDetection={runPatternDetection} />}
      {tab === "whistleblower" && <WhistleblowerTab data={data} tip={tip} setTip={setTip} submitWhistleblower={submitWhistleblower} tipReceipt={tipReceipt} />}
      {tab === "map" && <MiningMapTab logs={data.logs} />}
    </div>
  );
}
