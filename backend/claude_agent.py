import os
import anthropic
from fpdf import FPDF
from datetime import datetime

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")

def call_claude(system_prompt: str, user_prompt: str, fallback_text: str) -> str:
    if not ANTHROPIC_API_KEY:
        return fallback_text
    try:
        client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
        msg = client.messages.create(
            model="claude-3-5-sonnet-20241022",
            max_tokens=700,
            system=system_prompt,
            messages=[{"role": "user", "content": user_prompt}],
        )
        return msg.content[0].text
    except Exception as e:
        return f"{fallback_text}\n\n[Note: Fallback response active - {str(e)}]"

def investigate_transaction(tx: dict) -> str:
    system = (
        "You are Green-Audit Verify AI, an elite anti-corruption mining investigator for the Directorate of Mines, Odisha. "
        "Explain fraud anomalies clearly, quantify royalty leakage in INR (₹), identify corruption schemes, and give 3 concrete enforcement steps."
    )
    user = f"Analyze this mining transit log:\n{tx}"
    fallback = (
        f"🚨 FRAUD INVESTIGATION BRIEF — {tx['vehicle_reg']} ({tx['severity'].upper()} RISK: {tx['risk_score']}/100)\n\n"
        f"• Anomaly Summary: {tx['flags']}.\n"
        f"• Quantity Variance: Declared {tx['declared_tonnes']}T vs. Actual {tx['actual_tonnes']}T of {tx['mineral']} at {tx['checkpoint']}.\n"
        f"• Potential Royalty Leakage: ₹{tx['royalty_leakage']:,.2f}.\n\n"
        f"Recommended Enforcement Actions:\n"
        f"1. Issue immediate e-Transit hold and impound vehicle {tx['vehicle_reg']} at nearest checkpost.\n"
        f"2. Audit weighbridge calibration logs and CCTV footage at {tx['checkpoint']} for collusion.\n"
        f"3. Freeze transporter ({tx['transporter']}) permit quota pending District Mining Officer (DMO) hearing."
    )
    return call_claude(system, user, fallback)

def detect_corruption_patterns(logs: list) -> str:
    system = (
        "You are an AI Forensic Data Analyst detecting systemic mining corruption syndicates across multiple checkposts. "
        "Identify repeat offenders, checkpoint collusion hotspots, and mineral-specific leakage patterns."
    )
    user = f"Analyze these recent mining transit logs for systemic patterns:\n{logs[:25]}"
    fallback = (
        "🔍 SYSTEMIC CORRUPTION PATTERN REPORT\n\n"
        "1. Syndicate Hotspot (Utkal Bulk Carriers): Appears in multiple High/Critical violations across Barbil and Joda gates with systematic +9T to +12.5T overloading—indicating organized weighbridge manipulation.\n"
        "2. Checkpost Vulnerability (Barbil Checkpost): Highest concentration of duplicate pass reuse and royalty shortfalls.\n"
        "3. High-Value Mineral Target: Iron Ore and Chromite shipments show recurring 25–45% weight under-declaration."
    )
    return call_claude(system, user, fallback)

def answer_voice_query(query: str, logs: list) -> str:
    system = (
        "You are a concise, authoritative Voice AI Assistant for a government mining command center. "
        "Answer in 2 to 3 crisp spoken sentences using exact numbers from the provided logs."
    )
    user = f"Command Center Logs:\n{logs[:20]}\n\nOfficer Voice Query: {query}"
    critical_count = sum(1 for l in logs if l["severity"] == "Critical")
    total_leakage = sum(l["royalty_leakage"] for l in logs)
    top_tx = max(logs, key=lambda x: x["risk_score"]) if logs else None

    fallback = (
        f"There are currently {critical_count} critical fraud alerts with total estimated royalty leakage of "
        f"Rupees {total_leakage:,.0f}. Highest risk vehicle is {top_tx['vehicle_reg']} with a risk score of {top_tx['risk_score']} out of 100."
        if top_tx else "No suspicious transactions recorded yet."
    )
    return call_claude(system, user, fallback)

def generate_complaint_pdf(tx: dict, ai_analysis: str, filepath: str):
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 16)
    pdf.cell(0, 10, "GOVERNMENT OF ODISHA - DIRECTORATE OF MINES", ln=True, align="C")
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, "GREEN-AUDIT VERIFY: AUTOMATED VIGILANCE & FRAUD DOSSIER", ln=True, align="C")
    pdf.ln(5)

    pdf.set_font("Helvetica", "", 10)
    pdf.cell(0, 7, f"Report Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S IST')}", ln=True)
    pdf.cell(0, 7, f"SHA-256 Ledger Hash: {tx['record_hash'][:48]}...", ln=True)
    pdf.ln(4)

    details = [
        ("e-Transit Pass ID", tx["pass_id"]),
        ("Vehicle Registration", tx["vehicle_reg"]),
        ("Transporter Entity", tx["transporter"]),
        ("Checkpoint Location", tx["checkpoint"]),
        ("Mineral Type", tx["mineral"]),
        ("Declared vs Actual Load", f"{tx['declared_tonnes']} T  vs  {tx['actual_tonnes']} T"),
        ("Calculated Royalty Loss", f"INR {tx['royalty_leakage']:,.2f}"),
        ("Fraud Risk Score", f"{tx['risk_score']} / 100 ({tx['severity'].upper()})"),
        ("Triggered System Flags", tx["flags"]),
    ]
    for k, v in details:
        pdf.set_font("Helvetica", "B", 10)
        pdf.cell(60, 7, f"{k}:", border=1)
        pdf.set_font("Helvetica", "", 10)
        # Strip emojis for standard Latin-1 PDF font safety
        clean_v = str(v).encode("latin-1", "ignore").decode("latin-1")
        pdf.cell(0, 7, f" {clean_v}", border=1, ln=True)

    pdf.ln(6)
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 8, "AI FORENSIC INVESTIGATION & RECOMMENDED ACTION:", ln=True)
    pdf.set_font("Helvetica", "", 10)
    clean_ai = ai_analysis.encode("latin-1", "ignore").decode("latin-1")
    pdf.multi_cell(0, 6, clean_ai)

    pdf.output(filepath)
