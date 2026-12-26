"""Real-time PostgreSQL database connector & telemetry loader for Wachemo Python ML."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any, Dict, List, Optional
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse

import psycopg
from dotenv import load_dotenv
from psycopg.rows import dict_row

# Load backend/.env automatically so Python and Node share the exact same PostgreSQL URL
BACKEND_ENV = Path(__file__).resolve().parent.parent / "backend" / ".env"
AI_ENV = Path(__file__).resolve().parent / ".env"
if BACKEND_ENV.exists():
    load_dotenv(BACKEND_ENV)
if AI_ENV.exists():
    load_dotenv(AI_ENV, override=True)


def get_clean_dsn() -> Optional[str]:
    """Strip Prisma-only query parameters like ?schema=public before passing to psycopg."""
    if BACKEND_ENV.exists():
        load_dotenv(BACKEND_ENV, override=True)
    if AI_ENV.exists():
        load_dotenv(AI_ENV, override=True)
    raw = os.getenv("DATABASE_URL", "").strip().strip('"').strip("'")
    if not raw:
        return None
    parsed = urlparse(raw)
    qs = parse_qs(parsed.query)
    qs.pop("schema", None)
    clean_query = urlencode({k: v[0] for k, v in qs.items()})
    return urlunparse(parsed._replace(query=clean_query))


def get_connection() -> Optional[psycopg.Connection]:
    dsn = get_clean_dsn()
    if not dsn:
        return None
    try:
        return psycopg.connect(dsn, row_factory=dict_row, connect_timeout=4)
    except Exception:
        return None


def test_db_connection() -> Dict[str, Any]:
    dsn = get_clean_dsn()
    if not dsn:
        return {"connected": False, "error": "DATABASE_URL is not configured in backend/.env"}
    try:
        with psycopg.connect(dsn, connect_timeout=4) as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT current_database(), version()")
                row = cur.fetchone()
                return {
                    "connected": True,
                    "database": row[0] if row else "wachemo_db",
                    "postgresVersion": str(row[1]).split(",")[0] if row else "PostgreSQL",
                }
    except Exception as exc:
        return {"connected": False, "error": str(exc)}


def fetch_snapshot() -> Optional[Dict[str, Any]]:
    """Load real-time university snapshot directly from PostgreSQL tables."""
    conn = get_connection()
    if conn is None:
        return None

    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute('SELECT * FROM "College" WHERE "isActive" = true ORDER BY name ASC')
                colleges = cur.fetchall()

                cur.execute(
                    '''
                    SELECT d.*, c.name AS "collegeName", c."amharicName" AS "collegeAmharicName"
                    FROM "Department" d
                    JOIN "College" c ON d."collegeId" = c.id
                    WHERE d."isActive" = true
                    ORDER BY d.name ASC
                    '''
                )
                departments = cur.fetchall()

                cur.execute('SELECT * FROM "OfficialStudentRecord" ORDER BY "uploadedAt" DESC')
                students = cur.fetchall()

                cur.execute('SELECT * FROM "Dormitory" WHERE "isActive" = true ORDER BY "blockNumber" ASC')
                dormitories = cur.fetchall()

                cur.execute('SELECT * FROM "Room" ORDER BY "roomNumber" ASC')
                rooms = cur.fetchall()

                cur.execute('SELECT * FROM "Bed" ORDER BY "bedNumber" ASC')
                beds = cur.fetchall()

                cur.execute('SELECT * FROM "AccommodationApplication" ORDER BY "appliedDate" DESC')
                applications = cur.fetchall()

                cur.execute('SELECT * FROM "MaintenanceComplaint" ORDER BY "createdAt" DESC')
                complaints = cur.fetchall()

                cur.execute('SELECT * FROM "Property" ORDER BY "createdAt" DESC')
                properties = cur.fetchall()

                cur.execute('SELECT id, email, role, "fullName", "studentId", phone, status, "assignedDormName", "assignedArea" FROM "User"')
                users = cur.fetchall()

                cur.execute('SELECT * FROM "AiChatLog" ORDER BY "createdAt" DESC LIMIT 200')
                chat_logs = cur.fetchall()

                # Nest beds inside rooms
                beds_by_room: Dict[str, List[Dict[str, Any]]] = {}
                for b in beds:
                    beds_by_room.setdefault(b["roomId"], []).append(b)
                for r in rooms:
                    r["beds"] = beds_by_room.get(r["id"], [])

                return {
                    "source": "PostgreSQL",
                    "colleges": colleges,
                    "departments": departments,
                    "students": students,
                    "dormitories": dormitories,
                    "rooms": rooms,
                    "applications": applications,
                    "complaints": complaints,
                    "properties": properties,
                    "users": users,
                    "chatLogs": chat_logs,
                }
    except Exception:
        return None
    finally:
        conn.close()


def log_ai_chat(
    query: str,
    language: str,
    intent: str,
    confidence: float,
    response: str,
    model_name: str,
    student_id: Optional[str] = None,
) -> None:
    conn = get_connection()
    if conn is None:
        return
    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute(
                    '''
                    INSERT INTO "AiChatLog" (id, query, language, intent, confidence, response, "modelName", "studentId", "createdAt")
                    VALUES (gen_random_uuid()::text, %s, %s, %s, %s, %s, %s, %s, NOW())
                    ''',
                    (query, language, intent, float(confidence), response, model_name, student_id),
                )
    except Exception:
        pass
    finally:
        conn.close()


def log_ai_model_run(
    model_name: str,
    training_rows: int,
    metric_name: str,
    metric_value: float,
) -> None:
    conn = get_connection()
    if conn is None:
        return
    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute(
                    '''
                    INSERT INTO "AiModelRun" (id, "modelName", "trainingRows", "metricName", "metricValue", "dataSource", "trainedAt")
                    VALUES (gen_random_uuid()::text, %s, %s, %s, %s, 'PostgreSQL', NOW())
                    ''',
                    (model_name, int(training_rows), metric_name, float(metric_value)),
                )
    except Exception:
        pass
    finally:
        conn.close()
