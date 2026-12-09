import sqlite3
import hashlib
from datetime import datetime, timedelta

DB_NAME = "green_audit.db"

CHECKPOINTS = {
    "Joda Gate": {"lat": 22.0125, "lon": 85.4320, "district": "Keonjhar"},
    "Barbil Checkpost": {"lat": 22.1167, "lon": 85.3833, "district": "Keonjhar"},
    "Talcher Gate": {"lat": 20.9501, "lon": 85.2168, "district": "Angul"},
    "Sukinda Gate": {"lat": 20.9712, "lon": 85.9154, "district": "Jajpur"},
    "Paradip Port Gate": {"lat": 20.2654, "lon": 86.6765, "district": "Jagatsinghpur"},
}

MINERAL_RATES = {
    "Iron Ore": 15000,      # ₹ per tonne royalty benchmark
    "Chromite": 28000,
    "Coal": 8500,
    "Manganese": 19000,
}

def get_db():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def compute_hash(data_str: str, prev_hash: str) -> str:
    return hashlib.sha256(f"{data_str}|{prev_hash}".encode()).hexdigest()

def init_db():
    conn = get_db()
    c = conn.cursor()

    c.executescript("""
    CREATE TABLE IF NOT EXISTS transit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pass_id TEXT,
        vehicle_reg TEXT,
        transporter TEXT,
        mineral TEXT,
        declared_tonnes REAL,
        actual_tonnes REAL,
        checkpoint TEXT,
        timestamp TEXT,
        permit_status TEXT,
        risk_score INTEGER,
        severity TEXT,
        royalty_leakage REAL,
        flags TEXT,
        prev_hash TEXT,
        record_hash TEXT,
        status TEXT DEFAULT 'Open'
    );

    CREATE TABLE IF NOT EXISTS complaints (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tracking_id TEXT UNIQUE,
        location TEXT,
        category TEXT,
        ai_severity TEXT,
        description TEXT,
        ai_summary TEXT,
        timestamp TEXT,
        status TEXT DEFAULT 'Submitted'
    );
    """)

    # Seed realistic Odisha data if empty
    c.execute("SELECT COUNT(*) FROM transit_logs")
    if c.fetchone()[0] == 0:
        now = datetime.now()
        seed_records = [
            ("OD-ETP-9001", "OD02AB1234", "Kalinga Minerals Logistics", "Iron Ore", 20.0, 20.2, "Joda Gate", (now - timedelta(hours=5)).isoformat(), "Valid", 8, "Low", 0, "Normal transit", "Open"),
            ("OD-ETP-9002", "OD09C4512", "Utkal Bulk Carriers", "Iron Ore", 22.0, 34.5, "Barbil Checkpost", (now - timedelta(hours=4)).isoformat(), "Valid", 78, "Critical", 187500, "Excess weight (+12.5T); Royalty shortfall", "Under Investigation"),
            ("OD-ETP-9003", "OD14K8899", "Mahanadi Coal Movers", "Coal", 25.0, 25.0, "Talcher Gate", (now - timedelta(hours=3)).isoformat(), "Expired", 65, "High", 212500, "Expired e-Transit Pass", "Open"),
            ("OD-ETP-9004", "OD09C4512", "Utkal Bulk Carriers", "Iron Ore", 22.0, 31.0, "Joda Gate", (now - timedelta(hours=2)).isoformat(), "Valid", 72, "High", 135000, "Repeat offender transporter; Excess weight (+9.0T)", "Open"),
            ("OD-ETP-9005", "OD05Z7721", "Eastern Chromite Corp", "Chromite", 18.0, 24.0, "Sukinda Gate", (now - timedelta(hours=1)).isoformat(), "Valid", 68, "High", 168000, "Excess weight (+6.0T); High-value mineral variance", "Open"),
            ("OD-ETP-9006", "OD09C4512", "Utkal Bulk Carriers", "Iron Ore", 20.0, 29.0, "Barbil Checkpost", (now - timedelta(minutes=45)).isoformat(), "Duplicate", 92, "Critical", 135000, "Duplicate Pass ID; Repeat offender", "Escalated"),
        ]
        prev_hash = "0" * 64
        for r in seed_records:
            raw = f"{r[0]}|{r[1]}|{r[4]}|{r[5]}|{r[6]}|{r[7]}"
            rec_hash = compute_hash(raw, prev_hash)
            c.execute("""
                INSERT INTO transit_logs 
                (pass_id, vehicle_reg, transporter, mineral, declared_tonnes, actual_tonnes, checkpoint, timestamp, permit_status, risk_score, severity, royalty_leakage, flags, prev_hash, record_hash, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (*r[:13], prev_hash, rec_hash, r[13]))
            prev_hash = rec_hash

        c.execute("""
            INSERT INTO complaints (tracking_id, location, category, ai_severity, description, ai_summary, timestamp, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            "GAV-ANON-8492", "Near Baitarani Riverbed, Joda", "Illegal Riverbed Sand/Ore Extraction", "High",
            "Unmarked 12-wheeler tippers loading ore at night without transit passes near forest boundary.",
            "High-priority nocturnal extraction near protected forest buffer in Keonjhar.",
            (now - timedelta(hours=6)).isoformat(), "Under Review"
        ))

    conn.commit()
    conn.close()
