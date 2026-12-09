import math
from datetime import datetime
from database import get_db, CHECKPOINTS, MINERAL_RATES, compute_hash

def haversine_km(lat1, lon1, lat2, lon2):
    R = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2)**2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2)**2
    return R * (2 * math.atan2(math.sqrt(a), math.sqrt(1 - a)))

def evaluate_transaction(payload: dict):
    conn = get_db()
    c = conn.cursor()

    pass_id = payload["pass_id"].strip().upper()
    vehicle_reg = payload["vehicle_reg"].strip().upper()
    transporter = payload.get("transporter", "Unknown Logistics")
    mineral = payload["mineral"]
    declared = float(payload["declared_tonnes"])
    actual = float(payload["actual_tonnes"])
    checkpoint = payload["checkpoint"]
    permit_status = payload.get("permit_status", "Valid")
    now = datetime.now()
    now_iso = now.isoformat()

    risk_score = 0
    flags = []
    royalty_leakage = 0.0
    rate = MINERAL_RATES.get(mineral, 15000)

    # 1. Check Duplicate Pass ID in SHA-256 Ledger
    c.execute("SELECT * FROM transit_logs WHERE pass_id = ? ORDER BY id DESC LIMIT 1", (pass_id,))
    existing_pass = c.fetchone()
    if existing_pass:
        risk_score += 45
        permit_status = "Duplicate"
        flags.append(f"Duplicate e-Transit Pass (Already logged at {existing_pass['checkpoint']})")

    # 2. Check Permit Validity
    if permit_status == "Expired":
        risk_score += 40
        flags.append("Expired e-Transit Pass")
        royalty_leakage += actual * rate
    elif permit_status == "Invalid":
        risk_score += 50
        flags.append("Invalid/Unregistered Pass Signature")
        royalty_leakage += actual * rate

    # 3. Check Excess Load & Royalty Shortfall
    excess = actual - declared
    if excess > 0.5:
        pct_excess = (excess / max(declared, 1)) * 100
        weight_pts = min(45, int(pct_excess * 0.8) + 15)
        risk_score += weight_pts
        shortfall = round(excess * rate, 2)
        royalty_leakage += shortfall
        flags.append(f"Excess load +{excess:.1f}T (Royalty leakage: ₹{shortfall:,.0f})")

    # 4. Check Impossible Travel (Geo-Temporal Anomaly)
    c.execute("SELECT * FROM transit_logs WHERE vehicle_reg = ? ORDER BY id DESC LIMIT 1", (vehicle_reg,))
    last_vehicle_log = c.fetchone()
    if last_vehicle_log and last_vehicle_log["checkpoint"] != checkpoint:
        prev_cp = CHECKPOINTS.get(last_vehicle_log["checkpoint"])
        curr_cp = CHECKPOINTS.get(checkpoint)
        if prev_cp and curr_cp:
            dist_km = haversine_km(prev_cp["lat"], prev_cp["lon"], curr_cp["lat"], curr_cp["lon"])
            prev_time = datetime.fromisoformat(last_vehicle_log["timestamp"])
            hours_diff = max((now - prev_time).total_seconds() / 3600.0, 0.01)
            implied_speed = dist_km / hours_diff
            if implied_speed > 95.0:  # Physically impossible for heavy mining trucks in Odisha
                risk_score += 50
                flags.append(
                    f"IMPOSSIBLE TRAVEL: {last_vehicle_log['checkpoint']} -> {checkpoint} "
                    f"({dist_km:.0f} km in {hours_diff*60:.0f} mins = {implied_speed:.0f} km/h). Possible cloned plate!"
                )

    risk_score = min(100, max(5, risk_score))
    if risk_score >= 75:
        severity = "Critical"
    elif risk_score >= 50:
        severity = "High"
    elif risk_score >= 25:
        severity = "Medium"
    else:
        severity = "Low"

    if not flags:
        flags.append("Verified clean transit")

    # 5. Append to Tamper-Evident SHA-256 Chain
    c.execute("SELECT record_hash FROM transit_logs ORDER BY id DESC LIMIT 1")
    last_row = c.fetchone()
    prev_hash = last_row["record_hash"] if last_row else "0" * 64
    raw_data = f"{pass_id}|{vehicle_reg}|{declared}|{actual}|{checkpoint}|{now_iso}"
    record_hash = compute_hash(raw_data, prev_hash)
    flags_str = "; ".join(flags)

    c.execute("""
        INSERT INTO transit_logs 
        (pass_id, vehicle_reg, transporter, mineral, declared_tonnes, actual_tonnes, checkpoint, timestamp, permit_status, risk_score, severity, royalty_leakage, flags, prev_hash, record_hash)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (pass_id, vehicle_reg, transporter, mineral, declared, actual, checkpoint, now_iso, permit_status, risk_score, severity, royalty_leakage, flags_str, prev_hash, record_hash))

    new_id = c.lastrowid
    conn.commit()
    conn.close()

    return {
        "id": new_id,
        "pass_id": pass_id,
        "vehicle_reg": vehicle_reg,
        "transporter": transporter,
        "mineral": mineral,
        "declared_tonnes": declared,
        "actual_tonnes": actual,
        "checkpoint": checkpoint,
        "timestamp": now_iso,
        "permit_status": permit_status,
        "risk_score": risk_score,
        "severity": severity,
        "royalty_leakage": royalty_leakage,
        "flags": flags_str,
        "prev_hash": prev_hash,
        "record_hash": record_hash,
    }

def verify_ledger_integrity():
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM transit_logs ORDER BY id ASC")
    rows = c.fetchall()
    conn.close()

    prev_hash = "0" * 64
    for r in rows:
        raw = f"{r['pass_id']}|{r['vehicle_reg']}|{r['declared_tonnes']}|{r['actual_tonnes']}|{r['checkpoint']}|{r['timestamp']}"
        expected = compute_hash(raw, prev_hash)
        if expected != r["record_hash"]:
            return {"valid": False, "corrupted_id": r["id"], "total_blocks": len(rows)}
        prev_hash = r["record_hash"]
    return {"valid": True, "total_blocks": len(rows), "latest_hash": prev_hash}
