import os
import requests
from dotenv import load_dotenv

load_dotenv()

def dispatch_whatsapp_alert(tx: dict):
    sid = os.getenv("TWILIO_ACCOUNT_SID", "").strip()
    token = os.getenv("TWILIO_AUTH_TOKEN", "").strip()
    to_num = os.getenv("WHATSAPP_TO", "").strip()
    from_num = "whatsapp:+14155238886"  # Twilio Sandbox Number

    message = (
        f"🚨 *GREEN-AUDIT VERIFY: FLYING SQUAD DISPATCH*\n"
        f"━━━━━━━━━━━━━━━━━━━━━━\n"
        f"*Severity:* {tx['severity'].upper()} ({tx['risk_score']}/100)\n"
        f"*Vehicle:* {tx['vehicle_reg']}\n"
        f"*e-Transit Pass:* {tx['pass_id']}\n"
        f"*Checkpoint:* {tx['checkpoint']}\n"
        f"*Mineral:* {tx['mineral']} ({tx['declared_tonnes']}T decl vs {tx['actual_tonnes']}T actual)\n"
        f"*Royalty Leakage:* ₹{tx['royalty_leakage']:,.0f}\n"
        f"*Violations:* {tx['flags']}\n"
        f"*SHA-256 Hash:* {tx['record_hash'][:20]}...\n"
        f"━━━━━━━━━━━━━━━━━━━━━━\n"
        f"⚡ Action: Intercept vehicle at nearest Odisha checkpost."
    )

    if not sid or not token or not to_num:
        return {
            "sent": False,
            "mode": "Simulated WhatsApp Dispatch (Add TWILIO_ACCOUNT_SID & WHATSAPP_TO in .env)",
            "preview": message,
        }

    try:
        url = f"https://twilio.com{sid}/Messages.json"
        resp = requests.post(
            url,
            data={"From": from_num, "To": to_num, "Body": message},
            auth=(sid, token),
            timeout=6,
        )
        ok = resp.status_code in (200, 201)
        return {
            "sent": ok,
            "mode": "Live WhatsApp Flying-Squad Alert Sent!" if ok else f"Twilio Error ({resp.status_code}): {resp.text}",
            "preview": message,
        }
    except Exception as e:
        return {"sent": False, "mode": f"WhatsApp Dispatch Error: {str(e)}", "preview": message}
