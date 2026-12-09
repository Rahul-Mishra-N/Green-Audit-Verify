import os
import uuid
from datetime import datetime
from collections import defaultdict
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

from database import init_db, get_db, CHECKPOINTS
from ledger_engine import evaluate_transaction, verify_ledger_integrity
from vision_engine import estimate_truck_load_from_image, detect_illegal_mining_satellite
from whatsapp_alert import dispatch_whatsapp_alert
from claude_agent import (
    investigate_transaction,
    detect_corruption_patterns,
    answer_voice_query,
    generate_complaint_pdf,
)

init_db()
app = FastAPI(title="Green-Audit Verify API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class TransitRequest(BaseModel):
    pass_id: str
    vehicle_reg: str
    transporter: str
    mineral: str
    declared_tonnes: float
    actual_tonnes: float
    checkpoint: str
    permit_status: str = "Valid"

class VoiceQuery(BaseModel):
    query: str

class ComplaintRequest(BaseModel):
    location: str
    description: str

@app.get("/api/dashboard")
def get_dashboard():
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM transit_logs ORDER BY id DESC")
    logs = [dict(r) for r in c.fetchall()]
    c.execute("SELECT * FROM complaints ORDER BY id DESC")
    complaints = [dict(r) for r in c.fetchall()]
    conn.close()

    total_leakage = sum(l["royalty_leakage"] for l in logs)
    critical_alerts = sum(1 for l in logs if l["severity"] in ("High", "Critical"))
    ledger_status = verify_ledger_integrity()

    # Predictive Risk Analytics (#10)
    transporter_risk = defaultdict(list)
    checkpoint_risk = defaultdict(list)
    for l in logs:
        transporter_risk[l["transporter"]].append(l["risk_score"])
        checkpoint_risk[l["checkpoint"]].append(l["risk_score"])

    high_risk_transporters = sorted(
        [{"name": k, "avg_risk": round(sum(v)/len(v), 1), "trips": len(v)} for k, v in transporter_risk.items()],
        key=lambda x: x["avg_risk"],
        reverse=True,
    )
    checkpoint_hotspots = sorted(
        [{"checkpoint": k, "avg_risk": round(sum(v)/len(v), 1), "violations": sum(1 for s in v if s >= 50)} for k, v in checkpoint_risk.items()],
        key=lambda x: x["avg_risk"],
        reverse=True,
    )

    return {
        "kpis": {
            "total_inspections": len(logs),
            "critical_alerts": critical_alerts,
            "total_royalty_leakage": total_leakage,
            "ledger_valid": ledger_status["valid"],
            "ledger_blocks": ledger_status["total_blocks"],
        },
        "logs": logs,
        "complaints": complaints,
        "predictions": {
            "high_risk_transporters": high_risk_transporters,
            "checkpoint_hotspots": checkpoint_hotspots,
        },
        "checkpoints": list(CHECKPOINTS.keys()),
    }

@app.post("/api/verify-transit")
def verify_transit(req: TransitRequest):
    result = evaluate_transaction(req.model_dump())
    ai_report = investigate_transaction(result)
    wa = dispatch_whatsapp_alert(result) if result["risk_score"] >= 65 else {"sent": False, "mode": "Below threshold"}
    return {"transaction": result, "ai_investigation": ai_report, "whatsapp_dispatch": wa}

@app.get("/api/investigate/{tx_id}")
def get_investigation(tx_id: int):
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM transit_logs WHERE id = ?", (tx_id,))
    row = c.fetchone()
    conn.close()
    if not row:
        return {"error": "Not found"}
    tx = dict(row)
    return {"transaction": tx, "ai_investigation": investigate_transaction(tx)}

@app.get("/api/export-pdf/{tx_id}")
def export_pdf(tx_id: int):
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM transit_logs WHERE id = ?", (tx_id,))
    row = c.fetchone()
    conn.close()
    tx = dict(row)
    ai_text = investigate_transaction(tx)
    os.makedirs("reports", exist_ok=True)
    filepath = f"reports/Audit_Dossier_{tx['pass_id']}_{tx_id}.pdf"
    generate_complaint_pdf(tx, ai_text, filepath)
    return FileResponse(filepath, media_type="application/pdf", filename=os.path.basename(filepath))

@app.get("/api/patterns")
def get_patterns():
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM transit_logs ORDER BY id DESC")
    logs = [dict(r) for r in c.fetchall()]
    conn.close()
    return {"pattern_report": detect_corruption_patterns(logs)}

@app.post("/api/voice-query")
async def voice_query(payload: dict):
    q = payload.get("query", "").strip()
    ql = q.lower()

    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM transit_logs ORDER BY id DESC")
    logs = [dict(r) for r in c.fetchall()]
    c.execute("SELECT * FROM complaints ORDER BY id DESC")
    tips = [dict(r) for r in c.fetchall()]
    conn.close()

    critical = [x for x in logs if str(x.get("severity", "")).lower() in ("high", "critical") or x.get("risk_score", 0) >= 70]
    total_leakage = sum(x.get("royalty_leakage", 0) for x in logs)
    top_tx = max(logs, key=lambda x: x.get("risk_score", 0)) if logs else None

    matched_truck = next((x for x in logs if x.get("vehicle_reg", "").lower() in ql and x.get("vehicle_reg")), None)

    if matched_truck:
        ans = (
            f"Vehicle {matched_truck.get('vehicle_reg')} operated by {matched_truck.get('transporter')} "
            f"was scanned at {matched_truck.get('checkpoint')} carrying {matched_truck.get('actual_tonnes')} tonnes "
            f"against {matched_truck.get('declared_tonnes')} declared tonnes. Risk score is {matched_truck.get('risk_score')} out of 100 "
            f"with Rupees {matched_truck.get('royalty_leakage', 0):,} in estimated royalty leakage."
        )
    elif any(w in ql for w in ["hello", "hi", "hey", "namaste", "good morning", "good afternoon"]) and len(ql.split()) <= 4:
        ans = (
            f"Namaste Officer. Vigilance grid is active with {len(critical)} high or critical alerts out of {len(logs)} total scans "
            f"and Rupees {total_leakage:,} in detected royalty leakage. Ask me about any vehicle number, "
            f"checkpost, syndicate transporter, or citizen tip."
        )
    elif any(w in ql for w in ["tip", "whistleblower", "citizen", "complaint"]):
        if tips:
            latest = tips[0]
            ans = (
                f"There are {len(tips)} anonymous citizen reports in the queue. The latest is from "
                f"{latest.get('location', 'Keonjhar sector')}, classified as {latest.get('category', 'Illegal Mining')} "
                f"with {latest.get('severity', 'High')} priority."
            )
        else:
            ans = "There are currently zero pending citizen whistleblower reports."
    elif any(w in ql for w in ["transporter", "syndicate", "company", "carrier"]):
        counts = {}
        for x in critical:
            t = x.get("transporter", "Unknown")
            counts[t] = counts.get(t, 0) + x.get("royalty_leakage", 0)
        if counts:
            worst = max(counts.items(), key=lambda kv: kv[1])
            ans = (
                f"Top flagged syndicate transporter is {worst[0]}, linked to "
                f"Rupees {worst[1]:,} in suspected royalty evasion across {len(critical)} flagged trips."
            )
        else:
            ans = "No repeat transporter syndicates have crossed the risk threshold yet."
    elif any(w in ql for w in ["gate", "checkpost", "joda", "barbil", "talcher"]):
        ans = (
            f"Checkpost surveillance has logged {len(logs)} total weighbridge scans. "
            f"{len(critical)} trips triggered automated i3MS anomaly flags for overload or pass duplication."
        )
    elif any(w in ql for w in ["highest", "worst", "top", "vehicle", "truck", "od0", "offender"]) and top_tx:
        ans = (
            f"Worst offender vehicle is {top_tx.get('vehicle_reg')} operated by {top_tx.get('transporter')} "
            f"at {top_tx.get('checkpoint')}, carrying a risk score of {top_tx.get('risk_score')} out of 100 "
            f"and Rupees {top_tx.get('royalty_leakage', 0):,} in royalty leakage."
        )
    else:
        ans = (
            f"Vigilance briefing: {len(critical)} high or critical alerts detected out of {len(logs)} total scans, "
            f"totaling Rupees {total_leakage:,} in royalty leakage across {len(tips)} citizen reports. "
            f"Highest risk vehicle is {top_tx.get('vehicle_reg') if top_tx else 'N/A'} with score {top_tx.get('risk_score') if top_tx else 0} out of 100."
        )

    return {"answer": ans}


@app.post("/api/cv-estimate-load")
async def cv_estimate_load(declared_tonnes: float = Form(...), file: UploadFile = File(...)):
    img_bytes = await file.read()
    return estimate_truck_load_from_image(img_bytes, declared_tonnes)

@app.post("/api/satellite-scan")
async def satellite_scan(before: UploadFile = File(None), after: UploadFile = File(None)):
    b_bytes = await before.read() if before else None
    a_bytes = await after.read() if after else None
    return detect_illegal_mining_satellite(b_bytes, a_bytes)

@app.post("/api/whistleblower")
def submit_complaint(req: ComplaintRequest):
    tracking_id = f"GAV-ANON-{uuid.uuid4().hex[:6].upper()}"
    # Simple AI triage classification
    desc_lower = req.description.lower()
    if "night" in desc_lower or "forest" in desc_lower or "illegal" in desc_lower:
        category, severity = "Illegal Excavation / Forest Encroachment", "Critical"
    elif "overload" in desc_lower or "pass" in desc_lower:
        category, severity = "Transit Pass & Weighbridge Fraud", "High"
    else:
        category, severity = "Suspicious Mining Activity", "Medium"

    summary = f"Anonymous tip at {req.location}: {req.description[:120]}..."
    conn = get_db()
    c = conn.cursor()
    c.execute("""
        INSERT INTO complaints (tracking_id, location, category, ai_severity, description, ai_summary, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (tracking_id, req.location, category, severity, req.description, summary, datetime.now().isoformat()))
    conn.commit()
    conn.close()
    return {"tracking_id": tracking_id, "category": category, "severity": severity}


@app.post("/api/dispatch-squad/{tx_id}")
def manual_dispatch_whatsapp(tx_id: int):
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM transit_logs WHERE id = ?", (tx_id,))
    row = c.fetchone()
    conn.close()
    if not row:
        return {"error": "Transaction not found"}
    return dispatch_whatsapp_alert(dict(row))



@app.get("/api/syndicate-graph")
def get_syndicate_graph():
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM transit_logs ORDER BY id DESC")
    logs = [dict(r) for r in c.fetchall()]
    conn.close()

    nodes = {}
    edges = []

    for l in logs:
        t_id = f"T:{l['transporter']}"
        v_id = f"V:{l['vehicle_reg']}"
        c_id = f"C:{l['checkpoint']}"

        if t_id not in nodes:
            nodes[t_id] = {"id": t_id, "label": l["transporter"], "type": "transporter", "max_risk": l["risk_score"], "leakage": 0}
        nodes[t_id]["max_risk"] = max(nodes[t_id]["max_risk"], l["risk_score"])
        nodes[t_id]["leakage"] += l["royalty_leakage"]

        if v_id not in nodes:
            nodes[v_id] = {"id": v_id, "label": l["vehicle_reg"], "type": "vehicle", "max_risk": l["risk_score"], "leakage": 0}
        nodes[v_id]["max_risk"] = max(nodes[v_id]["max_risk"], l["risk_score"])
        nodes[v_id]["leakage"] += l["royalty_leakage"]

        if c_id not in nodes:
            nodes[c_id] = {"id": c_id, "label": l["checkpoint"], "type": "checkpoint", "max_risk": l["risk_score"], "leakage": 0}
        nodes[c_id]["max_risk"] = max(nodes[c_id]["max_risk"], l["risk_score"])
        nodes[c_id]["leakage"] += l["royalty_leakage"]

        edges.append({"source": t_id, "target": v_id, "risk": l["risk_score"], "pass_id": l["pass_id"]})
        edges.append({"source": v_id, "target": c_id, "risk": l["risk_score"], "pass_id": l["pass_id"]})

    return {"nodes": list(nodes.values()), "edges": edges}
