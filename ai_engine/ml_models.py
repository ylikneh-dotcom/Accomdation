"""Real-Time PostgreSQL-Driven Python Scikit-Learn Machine Learning Engine for Wachemo University."""

from __future__ import annotations

import platform
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, r2_score
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import FeatureUnion, Pipeline

from db import fetch_snapshot, log_ai_chat, log_ai_model_run, test_db_connection

MODELS_DIR = Path(__file__).resolve().parent / "saved_models"
MODELS_DIR.mkdir(parents=True, exist_ok=True)
BUNDLE_PATH = MODELS_DIR / "wachemo_pg_ml_bundle.joblib"


BASE_INTENTS: Dict[str, Dict[str, Any]] = {
    "intent_greeting": {
        "utterances": [
            "hello", "hi there", "good morning", "good afternoon", "hey ai",
            "who are you", "what can you do", "help me", "selam", "ሰላም", "ታዲያስ", "ማን ነህ",
        ],
        "action": None,
    },
    "intent_student_stats": {
        "utterances": [
            "how many students are registered", "total official students count",
            "how many freshman or remedial students", "students in software engineering",
            "list colleges and departments in database", "how many students by college or batch",
            "flagged or verified student records", "student statistics from database",
            "ስንት ተማሪዎች ተመዝግበዋል", "በኮሌጅ ወይም በዲፓርትመንት ስንት ተማሪ አለ", "የፍሬሽማን ተማሪዎች ብዛት",
            "የሪሜዲያል ተማሪዎች ስንት ናቸው", "በባች እና በዲፓርትመንት የተማሪዎች ብዛት", "ጠቅላላ ተማሪዎች ስንት ናቸው"
        ],
        "action": None,
    },
    "intent_dorm_availability": {
        "utterances": [
            "which dormitories have available beds", "free beds for female students",
            "available rooms in block 45 or block 46", "dormitory bed capacity and occupancy",
            "open accessible ground floor rooms", "how many beds are left in dorms",
            "ነፃ አልጋ ያላቸው ዶርሞች የትኞቹ ናቸው", "ለሴቶች ወይም ለወንዶች ክፍት ክፍል አለ", "የዶርም አልጋ አጠቃቀም ስንት ነው",
            "ክፍት ዶርም እና አልጋ አለ", "ብሎክ 45 ወይም ብሎክ 46 ስንት ነፃ አልጋ አለው"
        ],
        "action": "LOGIN",
    },
    "intent_dorm_allocation": {
        "utterances": [
            "how does room allocation work", "where is my assigned room and bed",
            "who are my roommates", "step by step department batch college placement",
            "special medical disability room assignment", "pending accommodation applications",
            "የእኔ የተመደበ ዶርም እና ክፍል የት ነው", "ከማን ጋር እኖራለሁ", "የዶርም ምደባ እንዴት ይሰራል",
            "የተመደብኩበት ክፍል እና አልጋ የት ነው", "ለልዩ ፍላጎት ተማሪዎች 1ኛ ፎቅ ምደባ"
        ],
        "action": "LOGIN",
    },
    "intent_maintenance_status": {
        "utterances": [
            "what maintenance issues or complaints exist right now", "urgent repair tickets",
            "water plumbing or electricity problems in dorms", "predictive maintenance risk blocks",
            "how do i submit a repair complaint", "which block has highest failure risk",
            "አሁን ያሉ የጥገና ችግሮች ምንድናቸው", "ከፍተኛ የጥገና ስጋት ያለበት ብሎክ የቱ ነው", "ብልሽት እንዴት ሪፖርት አደርጋለሁ",
            "የውሃ ወይም የመብራት ብልሽት ጥገና", "የጥገና ቅሬታዎችን አሳይ"
        ],
        "action": "LOGIN",
    },
    "intent_property_inventory": {
        "utterances": [
            "how many university properties are tracked", "assets needing repair or damaged",
            "show inventory equipment furniture beds microscopes computers",
            "which materials are in block 45 or engineering lab", "property condition summary",
            "ስንት ቋሚ ንብረቶች ተመዝግበዋል", "ጥገና የሚፈልጉ እቃዎች የትኞቹ ናቸው", "የንብረት ዝርዝር ሁኔታ",
            "የዩኒቨርሲቲ ንብረቶች እና እቃዎች ብዛት", "የተበላሹ ንብረቶች አሉ"
        ],
        "action": "LOGIN",
    },
    "intent_registration": {
        "utterances": [
            "how do i register as freshman or remedial student", "what is national id fan 16 digits",
            "senior student registration requirements", "phone number required for registration",
            "wcu id generation on registration date", "cr80 front and back student id card",
            "አዲስ ተማሪ እንዴት ይመዘገባል", "ብሔራዊ መታወቂያ 16 ቁጥር fan ምንድነው", "የተማሪ መታወቂያ ካርድ",
            "ፍሬሽማን እና ሪሜዲያል ምዝገባ", "የመታወቂያ ቅርጽ WCU"
        ],
        "action": "REGISTER",
    },
    "intent_curfew_security": {
        "utterances": [
            "what time do dormitory gates close", "curfew hours and qr gate pass",
            "proctor gate verification rules", "campus contact phone hosanna location",
            "የዶርም በር መዝጊያ ሰዓት ስንት ነው", "የqr ኮድ መግቢያ ፈቃድ", "ዋቸሞ ዩኒቨርሲቲ የት ነው",
            "የካምፓስ ስልክ ቁጥር እና አድራሻ", "ማታ በር መቼ ይዘጋል"
        ],
        "action": None,
    },
    "intent_ml_telemetry": {
        "utterances": [
            "how does machine learning work with postgresql", "show ai model accuracy and metrics",
            "are you connected to real database data", "retrain models on database records",
            "በpostgresql ዳታቤዝ እንዴት ይሰራል", "የማሽን ለርኒንግ ውጤትና ትክክለኛነት",
            "የኤአይ ሞዴል እንዴት ይሰራል"
        ],
        "action": None,
    },
}


class PostgresMLSuite:
    """Real-Time PostgreSQL-driven Scikit-Learn Machine Learning Engine."""

    def __init__(self) -> None:
        self.nlp_pipeline: Pipeline
        self.fact_vectorizer: TfidfVectorizer
        self.fact_docs: List[Dict[str, str]] = []
        self.fact_matrix: Any = None
        self.allocation_model: RandomForestRegressor
        self.complaint_nlp_model: Pipeline
        self.maintenance_risk_model: RandomForestClassifier
        self.metrics: Dict[str, Any] = {}
        self.train_from_database(save_bundle=True)

    def _build_dynamic_corpus_and_facts(self, snapshot: Optional[Dict[str, Any]]) -> Tuple[List[str], List[str], List[Dict[str, str]]]:
        texts: List[str] = []
        labels: List[str] = []
        facts: List[Dict[str, str]] = []

        for intent_id, spec in BASE_INTENTS.items():
            for utt in spec["utterances"]:
                texts.append(utt.lower())
                labels.append(intent_id)

        if snapshot:
            # Learn live entities directly from PostgreSQL tables so queries mentioning any college, dept, dorm, or asset route accurately
            for col in snapshot.get("colleges", []):
                c_name = str(col.get("name", ""))
                c_code = str(col.get("code", ""))
                if c_name:
                    texts.append(f"how many students in {c_name.lower()} {c_code.lower()}")
                    labels.append("intent_student_stats")
                    facts.append({
                        "en": f"College registered in PostgreSQL: {c_name} ({c_code}).",
                        "am": f"በዳታቤዝ የተመዘገበ ኮሌጅ፡ {col.get('amharicName') or c_name} ({c_code})::",
                    })

            for dept in snapshot.get("departments", []):
                d_name = str(dept.get("name", ""))
                c_name = str(dept.get("collegeName", ""))
                if d_name:
                    texts.append(f"students in {d_name.lower()} department")
                    labels.append("intent_student_stats")
                    facts.append({
                        "en": f"Department in PostgreSQL: {d_name} (under {c_name}).",
                        "am": f"ዲፓርትመንት፡ {dept.get('amharicName') or d_name} ({c_name})::",
                    })

            for dorm in snapshot.get("dormitories", []):
                dorm_name = str(dorm.get("name", ""))
                blk = str(dorm.get("blockNumber", ""))
                if dorm_name:
                    texts.append(f"beds available in {dorm_name.lower()} block {blk.lower()}")
                    labels.append("intent_dorm_availability")
                    texts.append(f"maintenance issues in {dorm_name.lower()} block {blk.lower()}")
                    labels.append("intent_maintenance_status")

            for prop in snapshot.get("properties", []):
                p_name = str(prop.get("name", ""))
                p_bld = str(prop.get("buildingName", ""))
                if p_name:
                    texts.append(f"condition and location of {p_name.lower()} in {p_bld.lower()}")
                    labels.append("intent_property_inventory")

            # Incremental online learning from past high-confidence chat interactions in PostgreSQL
            for chat in snapshot.get("chatLogs", []):
                q = str(chat.get("query", "")).strip().lower()
                intent = str(chat.get("intent", "")).strip()
                conf = float(chat.get("confidence", 0.0) or 0.0)
                if q and intent in BASE_INTENTS and conf >= 0.45:
                    texts.append(q)
                    labels.append(intent)

        if not facts:
            facts.append({
                "en": "Wachemo University residential system tracks students, dormitories, properties, and maintenance tickets in PostgreSQL.",
                "am": "የዋቸሞ ዩኒቨርሲቲ ሲስተም የተማሪዎችን፣ የዶርሞችን፣ የንብረቶችንና የጥገና ጥያቄዎችን መረጃ በPostgreSQL ያስተዳድራል::",
            })

        return texts, labels, facts

    def _train_nlp_classifier(self, snapshot: Optional[Dict[str, Any]]) -> Tuple[Pipeline, TfidfVectorizer, Any, List[Dict[str, str]], float, int]:
        texts, labels, facts = self._build_dynamic_corpus_and_facts(snapshot)

        vectorizer = FeatureUnion(
            [
                ("word", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)),
                ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)),
            ]
        )
        pipeline = Pipeline(
            [
                ("features", vectorizer),
                ("clf", LogisticRegression(alpha=0.1, max_iter=1500, random_state=42)),
            ]
        )
        pipeline.fit(texts, labels)
        skf = StratifiedKFold(n_splits=3, shuffle=True, random_state=42)
        cv_acc = float(np.mean(cross_val_score(pipeline, texts, labels, cv=skf, scoring="accuracy")))

        fact_vec = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)
        fact_mat = fact_vec.fit_transform([f"{f['en']} {f['am']}".lower() for f in facts])
        return pipeline, fact_vec, fact_mat, facts, cv_acc, len(texts)

    def _train_allocation_regressor(self, snapshot: Optional[Dict[str, Any]]) -> Tuple[RandomForestRegressor, float, int, int]:
        X_rows: List[List[float]] = []
        y_vals: List[float] = []
        real_db_rows = 0

        if snapshot:
            rooms_by_num = {str(r.get("roomNumber", "")): r for r in snapshot.get("rooms", [])}
            students_by_id = {str(s.get("studentId", "")): s for s in snapshot.get("students", [])}
            depts_to_college = {str(d.get("name", "")).lower(): str(d.get("collegeName", "")).lower() for d in snapshot.get("departments", [])}

            # Learn directly from historical AccommodationApplication outcomes in PostgreSQL
            for app in snapshot.get("applications", []):
                room_num = app.get("allocatedRoom") or app.get("aiRoomNumber")
                room = rooms_by_num.get(str(room_num or ""))
                if not room:
                    continue

                sn = 1.0 if app.get("specialNeeds") else 0.0
                acc = 1.0 if room.get("roomType") == "ACCESSIBLE" else 0.0
                fl = float(room.get("floorNumber", 1) or 1)
                beds = room.get("beds", [])
                cap = max(1.0, float(room.get("capacity", len(beds) or 4)))
                occ_ratio = float(room.get("occupiedCount", 0)) / cap

                target_dept = str(app.get("department", "")).strip().lower()
                target_batch = str(app.get("batch", "")).replace("Batch", "").replace("batch", "").strip().lower()
                target_col = str(app.get("college", "")).strip().lower()

                sdb_cnt = 0.0
                sd_cnt = 0.0
                sc_cnt = 0.0
                for bed in beds:
                    if bed.get("status") != "OCCUPIED" or bed.get("studentId") == app.get("studentIdNumber"):
                        continue
                    stu_rec = students_by_id.get(str(bed.get("studentId", "")))
                    b_dept = str(bed.get("studentDepartment") or (stu_rec or {}).get("departmentName") or "").strip().lower()
                    b_batch = str(bed.get("studentBatch") or (stu_rec or {}).get("batch") or "").replace("Batch", "").replace("batch", "").strip().lower()
                    b_col = str((stu_rec or {}).get("collegeName") or depts_to_college.get(b_dept, "")).strip().lower()
                    if target_dept and b_dept == target_dept:
                        sd_cnt += 1.0
                        if target_batch and b_batch == target_batch:
                            sdb_cnt += 1.0
                    if target_col and b_col == target_col:
                        sc_cnt += 1.0

                target_score = float(app.get("aiScore") or (99.0 if sn and fl == 1 else 95.0 if sdb_cnt > 0 else 90.0 if sd_cnt > 0 else 84.0 if sc_cnt > 0 else 76.0))
                X_rows.append([sn, acc, fl, sdb_cnt, sd_cnt, sc_cnt, occ_ratio])
                y_vals.append(target_score)
                real_db_rows += 1

        # Augment small initial DB datasets with policy-boundary samples so RandomForest covers all step tiers
        rng = np.random.default_rng(42)
        needed_aug = max(250, 1000 - len(X_rows))
        for _ in range(needed_aug):
            sn = float(rng.integers(0, 2))
            acc = float(rng.integers(0, 2))
            fl = float(rng.integers(1, 5))
            sdb = float(rng.integers(0, 4))
            sd = float(max(sdb, rng.integers(0, 4)))
            sc = float(max(sd, rng.integers(0, 4)))
            occ = float(rng.uniform(0.0, 0.75))

            if sn == 1.0:
                score = 99.0 if (acc == 1.0 and fl == 1.0) else (95.0 if fl == 1.0 else max(45.0, 75.0 - fl * 8.0))
            elif sdb > 0.0:
                score = 94.0 + min(4.5, sdb * 1.4) - fl * 0.3
            elif sd > 0.0:
                score = 88.0 + min(4.0, sd * 1.2) - fl * 0.4
            elif sc > 0.0:
                score = 81.0 + min(4.5, sc * 1.2) - fl * 0.4
            else:
                score = 76.0 - occ * 6.0 - fl * 0.5

            X_rows.append([sn, acc, fl, sdb, sd, sc, occ])
            y_vals.append(float(np.clip(score + rng.normal(0.0, 0.4), 35.0, 99.5)))

        X = np.array(X_rows, dtype=float)
        y = np.array(y_vals, dtype=float)
        # Weight actual PostgreSQL historical rows 4x heavier than synthetic baseline rows
        weights = np.array([4.0 if i < real_db_rows else 1.0 for i in range(len(X_rows))], dtype=float)

        split = int(0.8 * len(X))
        model = RandomForestRegressor(n_estimators=100, max_depth=10, random_state=42)
        model.fit(X[:split], y[:split], sample_weight=weights[:split])
        r2 = float(r2_score(y[split:], model.predict(X[split:])))
        model.fit(X, y, sample_weight=weights)
        return model, r2, len(X_rows), real_db_rows

    def _train_maintenance_models(self, snapshot: Optional[Dict[str, Any]]) -> Tuple[Pipeline, RandomForestClassifier, float, float, int]:
        # 1. Severity NLP Classifier trained from PostgreSQL MaintenanceComplaint descriptions + baseline safety patterns
        c_texts: List[str] = [
            "major water pipe burst flooding bathroom floor leak",
            "electrical spark short circuit smoke socket power outage",
            "sewer overflow toilet blocked flooding corridor",
            "bathroom sink leaking continuously low pressure",
            "dorm room main door lock broken cannot close",
            "upper bunk bed ladder loose broken rail hazard",
            "wifi router disconnected weak signal floor 2",
            "wooden study desk drawer handle broken chair loose",
            "minor paint peel wall scuff aesthetic check",
            "የውሃ ቧንቧ ፈንድቶ እያፈሰሰ ነው",
            "የኤሌክትሪክ ገመድ እያቃጠለ ነው አስቸኳይ",
            "የበር መቆለፊያ ተሰብሯል",
        ]
        c_labels: List[str] = [
            "URGENT", "URGENT", "URGENT", "HIGH", "HIGH", "HIGH",
            "MEDIUM", "MEDIUM", "LOW", "URGENT", "URGENT", "HIGH",
        ]
        db_complaints_count = 0
        if snapshot:
            for comp in snapshot.get("complaints", []):
                desc = str(comp.get("description", "")).strip()
                cat = str(comp.get("category", "")).strip()
                prio = str(comp.get("priority", "")).upper()
                if desc and prio in {"URGENT", "HIGH", "MEDIUM", "LOW"}:
                    c_texts.append(f"{cat} {desc}".lower())
                    c_labels.append(prio)
                    db_complaints_count += 1

        complaint_clf = Pipeline(
            [
                ("tfidf", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)),
                ("clf", LogisticRegression(alpha=0.25, max_iter=1000, random_state=42)),
            ]
        )
        complaint_clf.fit(c_texts, c_labels)
        comp_acc = float(accuracy_score(c_labels, complaint_clf.predict(c_texts)))

        # 2. Infrastructure Failure Risk Classifier learned from PostgreSQL Dormitory + MaintenanceComplaint records
        X_m_rows: List[List[float]] = []
        y_m_labels: List[str] = []

        if snapshot:
            dorms = snapshot.get("dormitories", [])
            complaints = snapshot.get("complaints", [])
            for d in dorms:
                d_name = str(d.get("name", ""))
                total_beds = max(1, int(d.get("totalBeds", 100)))
                occ_beds = int(d.get("occupiedBeds", 0))
                occ_ratio = min(1.0, occ_beds / float(total_beds))
                d_comps = [
                    c for c in complaints
                    if d_name.split(" ")[0].lower() in str(c.get("dormitoryName", "")).lower()
                    or d_name.lower() == str(c.get("dormitoryName", "")).lower()
                ]
                urgent_c = sum(1 for c in d_comps if str(c.get("priority", "")).upper() in {"URGENT", "HIGH"})
                plumb_c = sum(1 for c in d_comps if "WATER" in str(c.get("category", "")).upper())
                elec_c = sum(1 for c in d_comps if "ELECTR" in str(c.get("category", "")).upper())
                open_c = sum(1 for c in d_comps if str(c.get("status", "")).upper() not in {"COMPLETED", "VERIFIED", "REJECTED"})
                sig = len(d_comps) * 7.5 + urgent_c * 14.0 + open_c * 9.0 + occ_ratio * 24.0
                lbl = "HIGH" if sig >= 55.0 else ("MEDIUM" if sig >= 30.0 else "LOW")
                X_m_rows.append([float(len(d_comps)), float(urgent_c), float(plumb_c), float(elec_c), occ_ratio, float(open_c)])
                y_m_labels.append(lbl)

        rng = np.random.default_rng(7)
        for _ in range(600):
            tot = float(rng.integers(0, 14))
            urg = float(min(tot, rng.integers(0, 6)))
            plu = float(min(tot, rng.integers(0, 7)))
            ele = float(min(tot - plu, rng.integers(0, 6)))
            occ = float(rng.uniform(0.25, 1.0))
            opn = float(min(tot, rng.integers(0, 8)))
            sig = tot * 6.5 + urg * 13.0 + opn * 8.0 + occ * 24.0
            lbl = "HIGH" if sig >= 55.0 else ("MEDIUM" if sig >= 30.0 else "LOW")
            X_m_rows.append([tot, urg, plu, ele, occ, opn])
            y_m_labels.append(lbl)

        X_m = np.array(X_m_rows, dtype=float)
        y_m = np.array(y_m_labels)
        split = int(0.8 * len(X_m))
        rf_risk = RandomForestClassifier(n_estimators=100, max_depth=8, random_state=42)
        rf_risk.fit(X_m[:split], y_m[:split])
        risk_acc = float(accuracy_score(y_m[split:], rf_risk.predict(X_m[split:])))
        rf_risk.fit(X_m, y_m)

        return complaint_clf, rf_risk, comp_acc, risk_acc, db_complaints_count

    def train_from_database(self, save_bundle: bool = True) -> Dict[str, Any]:
        """Connect to live PostgreSQL database, harvest records, and train all scikit-learn models."""
        snapshot = fetch_snapshot()
        db_status = test_db_connection()

        nlp_pipe, fact_vec, fact_mat, facts, nlp_cv_acc, nlp_samples = self._train_nlp_classifier(snapshot)
        alloc_rf, alloc_r2, alloc_samples, real_alloc_rows = self._train_allocation_regressor(snapshot)
        comp_clf, risk_rf, comp_acc, risk_acc, db_comp_rows = self._train_maintenance_models(snapshot)

        self.nlp_pipeline = nlp_pipe
        self.fact_vectorizer = fact_vec
        self.fact_matrix = fact_mat
        self.fact_docs = facts
        self.allocation_model = alloc_rf
        self.complaint_nlp_model = comp_clf
        self.maintenance_risk_model = risk_rf

        db_counts = {
            "students": len(snapshot.get("students", [])) if snapshot else 0,
            "colleges": len(snapshot.get("colleges", [])) if snapshot else 0,
            "departments": len(snapshot.get("departments", [])) if snapshot else 0,
            "dormitories": len(snapshot.get("dormitories", [])) if snapshot else 0,
            "rooms": len(snapshot.get("rooms", [])) if snapshot else 0,
            "applications": real_alloc_rows,
            "complaints": db_comp_rows,
            "properties": len(snapshot.get("properties", [])) if snapshot else 0,
        }

        self.metrics = {
            "dataSource": "PostgreSQL (Live)" if snapshot else "Fallback (PostgreSQL Unreachable)",
            "postgresConnected": bool(db_status.get("connected")),
            "postgresDatabase": db_status.get("database"),
            "postgresCounts": db_counts,
            "nlpModel": "TF-IDF (Word 1-2 + Char 3-5) + LogisticRegression + Live PostgreSQL QA",
            "nlpCrossValAccuracy": round(nlp_cv_acc, 4),
            "nlpTrainingUtterances": nlp_samples,
            "nlpIntentClasses": len(BASE_INTENTS),
            "allocationModel": "RandomForestRegressor (n_estimators=100, weighted PostgreSQL history)",
            "allocationR2Score": round(alloc_r2, 4),
            "allocationTrainingSamples": alloc_samples,
            "allocationRealDbRows": real_db_rows_val(real_alloc_rows),
            "maintenanceSeverityModel": "Char-TF-IDF + LogisticRegression (PostgreSQL complaints)",
            "maintenanceRiskModel": "RandomForestClassifier (n_estimators=100, PostgreSQL telemetry)",
            "maintenanceRiskAccuracy": round(risk_acc, 4),
            "complaintSeverityAccuracy": round(comp_acc, 4),
        }

        if snapshot:
            log_ai_model_run("WachemoMLSuite_NLP", nlp_samples, "cv_accuracy", nlp_cv_acc)
            log_ai_model_run("WachemoMLSuite_AllocationRF", alloc_samples, "r2_score", alloc_r2)
            log_ai_model_run("WachemoMLSuite_MaintenanceRF", len(snapshot.get("dormitories", [])) + 600, "accuracy", risk_acc)

        if save_bundle:
            joblib.dump(
                {
                    "nlp_pipeline": self.nlp_pipeline,
                    "fact_vectorizer": self.fact_vectorizer,
                    "fact_matrix": self.fact_matrix,
                    "fact_docs": self.fact_docs,
                    "allocation_model": self.allocation_model,
                    "complaint_nlp_model": self.complaint_nlp_model,
                    "maintenance_risk_model": self.maintenance_risk_model,
                    "metrics": self.metrics,
                },
                BUNDLE_PATH,
            )

        return self.metrics

    def _answer_from_snapshot(
        self,
        query: str,
        intent: str,
        confidence: float,
        snapshot: Dict[str, Any],
        context: Optional[Dict[str, Any]],
        source_label_en: str = "PostgreSQL",
        source_label_am: str = "የPostgreSQL ዳታቤዝ",
    ) -> Tuple[str, str]:
        """Compose factual, live answers directly from PostgreSQL query results (or live state snapshot)."""
        q_lower = query.lower()
        students = snapshot.get("students", [])
        colleges = snapshot.get("colleges", [])
        departments = snapshot.get("departments", [])
        dormitories = snapshot.get("dormitories", [])
        rooms = snapshot.get("rooms", [])
        applications = snapshot.get("applications", [])
        complaints = snapshot.get("complaints", [])
        properties = snapshot.get("properties", [])

        # Detect specific entities mentioned in user query directly against live DB entities
        matched_dept = next((d for d in departments if str(d.get("name", "")).lower() in q_lower), None)
        matched_col = next((c for c in colleges if str(c.get("name", "")).lower() in q_lower or str(c.get("code", "")).lower() in q_lower.split()), None)
        matched_dorm = next((d for d in dormitories if str(d.get("blockNumber", "")).lower() in q_lower or str(d.get("name", "")).lower().split(" - ")[0].lower() in q_lower), None)
        student_id_ctx = (context or {}).get("studentId") or (context or {}).get("studentIdNumber")

        # 1. Student counts & academic classifications
        if intent == "intent_student_stats" or matched_dept or matched_col or any(k in q_lower for k in ["freshman", "remedial", "senior", "ፍሬሽማን", "ሪሜዲያል", "ዲፓርትመንት", "ኮሌጅ"]):
            subset = students
            scope_en = "across the university"
            scope_am = "በዩኒቨርሲቲው ውስጥ"

            if matched_dept:
                d_name = str(matched_dept["name"])
                subset = [s for s in students if str(s.get("departmentName", "")).lower() == d_name.lower()]
                scope_en = f"in {d_name}"
                scope_am = f"በ{matched_dept.get('amharicName') or d_name} ዲፓርትመንት"
            elif matched_col:
                c_name = str(matched_col["name"])
                subset = [s for s in students if str(s.get("collegeName", "")).lower() == c_name.lower()]
                scope_en = f"in {c_name}"
                scope_am = f"በ{matched_col.get('amharicName') or c_name}"
            elif "freshman" in q_lower or "ፍሬሽማን" in query:
                subset = [s for s in students if str(s.get("studentCategory", "")).upper() == "FRESHMAN"]
                scope_en = "in Freshman intake"
                scope_am = "በፍሬሽማን ምድብ"
            elif "remedial" in q_lower or "ሪሜዲያል" in query:
                subset = [s for s in students if str(s.get("studentCategory", "")).upper() == "REMEDIAL"]
                scope_en = "in Remedial intake"
                scope_am = "በሪሜዲያል ምድብ"
            elif "senior" in q_lower or "ነባር" in query:
                subset = [s for s in students if str(s.get("studentCategory", "SENIOR")).upper() == "SENIOR"]
                scope_en = "in Senior cohorts"
                scope_am = "በነባር ተማሪዎች"

            total = len(subset)
            verified = sum(1 for s in subset if s.get("status") == "VERIFIED")
            registered = sum(1 for s in subset if s.get("isRegistered"))
            flagged = sum(1 for s in subset if s.get("status") == "FLAGGED")
            males = sum(1 for s in subset if s.get("gender") == "MALE")
            females = sum(1 for s in subset if s.get("gender") == "FEMALE")

            sample_names = ", ".join(f"{s['fullName']} ({s['studentId'] if s['studentId'] != 'PENDING-ID' else (s.get('entranceId') or 'PENDING')})" for s in subset[:3])
            en = (
                f"Live {source_label_en} Roster Query ({scope_en}): {total} student(s) found — "
                f"{verified} verified, {registered} active portal account(s), {flagged} flagged ({males} Male / {females} Female). "
                f"Colleges active: {len(colleges)}, Departments active: {len(departments)}."
                + (f" Records: {sample_names}." if sample_names else "")
            )
            am = (
                f"ከ{source_label_am} የተገኘ መረጃ ({scope_am})፡ ጠቅላላ {total} ተማሪዎች — "
                f"{verified} የተረጋገጡ፣ {registered} አካውንት የከፈቱ፣ {flagged} የተጠቆሙ ({males} ወንድ / {females} ሴት)። "
                f"{len(colleges)} ኮሌጆች እና {len(departments)} ዲፓርትመንቶች አሉ::"
            )
            return en, am

        # 2. Live Dormitory & Bed Availability
        if intent == "intent_dorm_availability":
            target_gender = "FEMALE" if any(k in q_lower for k in ["female", "women", "girl", "ሴት"]) else ("MALE" if any(k in q_lower for k in ["male", "men", "boy", "ወንድ"]) else None)
            avail_lines_en: List[str] = []
            avail_lines_am: List[str] = []
            total_free_beds = 0
            for d in dormitories:
                if matched_dorm and d["id"] != matched_dorm["id"]:
                    continue
                if target_gender and d.get("genderType") != target_gender:
                    continue
                d_rooms = [r for r in rooms if r.get("dormitoryId") == d["id"]]
                room_summaries_en = []
                room_summaries_am = []
                for r in d_rooms:
                    free_beds = [b for b in r.get("beds", []) if b.get("status") == "AVAILABLE"]
                    if free_beds:
                        total_free_beds += len(free_beds)
                        room_summaries_en.append(f"{r['roomNumber']} ({len(free_beds)} open, Floor {r['floorNumber']})")
                        room_summaries_am.append(f"{r['roomNumber']} ({len(free_beds)} ክፍት፣ {r['floorNumber']}ኛ ፎቅ)")
                occ = int(d.get("occupiedBeds", 0))
                tot = int(d.get("totalBeds", 0))
                rem = max(0, tot - occ)
                g_type = d.get("genderType")
                g_am = "ወንድ" if g_type == "MALE" else ("ሴት" if g_type == "FEMALE" else "ድብልቅ")
                d_am_name = d.get("amharicName") or d["name"]
                avail_lines_en.append(
                    f"• {d['name']} ({g_type}): {rem}/{tot} block beds remaining"
                    + (f" | Open rooms: {', '.join(room_summaries_en)}" if room_summaries_en else "")
                )
                avail_lines_am.append(
                    f"• {d_am_name} ({g_am})፡ ከ{tot} አልጋዎች {rem} ቀሪ አልጋዎች"
                    + (f" | ክፍት ክፍሎች፡ {', '.join(room_summaries_am)}" if room_summaries_am else "")
                )

            en = f"Live {source_label_en} Dormitory & Room Matrix:\n" + ("\n".join(avail_lines_en) if avail_lines_en else "Block 45 (Men) and Block 46 (Women) track active dormitory capacity.")
            am = f"ከ{source_label_am} የተገኘ የዶርምና ክፍል ሁኔታ ({total_free_beds} ክፍት የክፍል አልጋዎች ተገኝተዋል)፡\n" + ("\n".join(avail_lines_am) if avail_lines_am else "ብሎክ 45 (ወንዶች) እና ብሎክ 46 (ሴቶች) ክፍት አልጋዎች አሏቸው::")
            return en, am

        # 3. Student's personal placement OR step-by-step allocation state
        if intent == "intent_dorm_allocation":
            pending_apps = [a for a in applications if a.get("status") in {"PENDING", "AI_RECOMMENDED"}]
            allocated_apps = [a for a in applications if a.get("status") == "ALLOCATED"]

            if student_id_ctx:
                my_app = next((a for a in applications if a.get("studentIdNumber") == student_id_ctx), None)
                if my_app and my_app.get("allocatedRoom"):
                    room_obj = next((r for r in rooms if r.get("roomNumber") == my_app.get("allocatedRoom")), None)
                    mates = [
                        f"{b.get('studentName')} ({b.get('studentDepartment')})"
                        for b in (room_obj or {}).get("beds", [])
                        if b.get("status") == "OCCUPIED" and b.get("studentId") != student_id_ctx
                    ]
                    en = (
                        f"Your Live {source_label_en} Placement: {my_app.get('allocatedDorm')}, Room {my_app.get('allocatedRoom')}, "
                        f"{my_app.get('allocatedBed')}. Roommates: {', '.join(mates) if mates else 'None yet'}. "
                        f"(AI Score: {my_app.get('aiScore') or 95} — {my_app.get('aiReason') or 'Step-by-step cohort allocation'})."
                    )
                    am = (
                        f"የእርስዎ ከ{source_label_am} የተገኘ ምደባ፡ {my_app.get('allocatedDorm')}፣ ክፍል {my_app.get('allocatedRoom')}፣ "
                        f"{my_app.get('allocatedBed')}። የክፍል ጓደኞች፡ {', '.join(mates) if mates else 'ገና አልተመደቡም'}::"
                    )
                    return en, am

            en = (
                f"Live {source_label_en} Accommodation Pipeline: {len(allocated_apps)} allocated application(s) and {len(pending_apps)} awaiting/recommended placement. "
                f"Allocation follows strict order except Special Case Overrides (Priority 0 Floor 1): "
                f"Step 1 Same Dept & Batch -> Step 2 Same Dept -> Step 3 Same College -> Step 4 Open Cohort Room."
            )
            am = (
                f"በ{source_label_am} ውስጥ {len(allocated_apps)} የተመደቡ እና {len(pending_apps)} በመጠባበቅ ላይ ያሉ ማመልከቻዎች አሉ:: "
                f"ምደባው ከልዩ ፍላጎት (1ኛ ፎቅ) በቀር በቅደም ተከተል (ተመሳሳይ ዲፓርትመንትና ባች -> ተመሳሳይ ዲፓርትመንት -> ተመሳሳይ ኮሌጅ) ይሰራል::"
            )
            return en, am

        # 4. Live Maintenance Tickets & ML Failure Risk
        if intent == "intent_maintenance_status":
            risk_report = self.predict_maintenance_risks(dormitories, complaints)
            top_risk = risk_report["predictions"][0] if risk_report["predictions"] else None
            open_tickets = [c for c in complaints if c.get("status") not in {"COMPLETED", "VERIFIED", "REJECTED"}]
            if matched_dorm:
                b_prefix = str(matched_dorm["name"]).split(" ")[0].lower()
                open_tickets = [c for c in open_tickets if b_prefix in str(c.get("dormitoryName", "")).lower()]

            ticket_preview = "; ".join(
                f"{c['ticketNumber']} [{c['priority']}] {c['dormitoryName']} {c['roomNumber']} — {c['description']}"
                for c in open_tickets[:3]
            )
            en = (
                f"Live {source_label_en} Maintenance Status: {len(open_tickets)} active ticket(s) out of {len(complaints)} total records. "
                + (f"Highest ML Risk Block: {top_risk['block']} ({top_risk['risk']}% {top_risk['riskLevel']}). " if top_risk else "")
                + (f"Recent Tickets: {ticket_preview}" if ticket_preview else "No open maintenance tickets.")
            )
            am = (
                f"ከ{source_label_am} የተገኘ የጥገና ሁኔታ፡ ከጠቅላላ {len(complaints)} መዝገቦች {len(open_tickets)} ክፍት ቲኬቶች አሉ:: "
                + (f"ከፍተኛ የML ስጋት፡ {top_risk['block']} ({top_risk['risk']}% - {top_risk['riskLevel']})።" if top_risk else "")
            )
            return en, am

        # 5. Live Property Inventory
        if intent == "intent_property_inventory":
            repair_items = [p for p in properties if p.get("condition") in {"NEEDS_REPAIR", "DAMAGED", "MISSING"}]
            good_items = [p for p in properties if p.get("condition") in {"EXCELLENT", "GOOD"}]
            repair_names = ", ".join(f"{p['name']} ({p['propertyCode']} - {p['buildingName']})" for p in repair_items[:3])
            en = (
                f"Live {source_label_en} Property Registry: {len(properties)} fixed assets tracked "
                f"({len(good_items)} Good/Excellent, {len(repair_items)} Needs Repair/Damaged). "
                + (f"Flagged Assets: {repair_names}." if repair_names else "All assets in good condition.")
            )
            am = (
                f"በ{source_label_am} የተመዘገቡ ቋሚ ንብረቶች፡ {len(properties)} እቃዎች ({len(good_items)} በጥሩ ሁኔታ፣ {len(repair_items)} ጥገና የሚፈልጉ)። "
                + (f"ጥገና የሚፈልጉ፡ {repair_names}።" if repair_names else "")
            )
            return en, am

        # 6. Registration / Curfew / ML Telemetry
        if intent == "intent_registration":
            fresh_cnt = sum(1 for s in students if s.get("studentCategory") == "FRESHMAN")
            rem_cnt = sum(1 for s in students if s.get("studentCategory") == "REMEDIAL")
            en = (
                f"Student Portal Verification tracks {len(students)} official records "
                f"({fresh_cnt} Freshman, {rem_cnt} Remedial, {max(0, len(students) - fresh_cnt - rem_cnt)} Senior). "
                f"Freshman & Remedial students provide Entrance ID, Full Name, mandatory 16-digit National ID (FAN), Phone Number, and Photo (WCU/<year>/**** ID & batch year generate automatically on registration date)."
            )
            am = (
                f"የተማሪ ምዝገባ {len(students)} ይፋዊ መዝገቦችን ({fresh_cnt} ፍሬሽማን፣ {rem_cnt} ሪሜዲያል) ያረጋግጣል:: "
                f"ፍሬሽማንና ሪሜዲያል Entrance ID፣ ሙሉ ስም፣ 16-አሃዝ FAN፣ ስልክ እና ፎቶ ብቻ ያስገባሉ::"
            )
            return en, am

        if intent == "intent_ml_telemetry":
            db_note = f"PostgreSQL `{self.metrics.get('postgresDatabase')}`" if self.metrics.get("postgresConnected") else "Python ML (awaiting backend/.env PostgreSQL password)"
            en = (
                f"Python Scikit-Learn ML Telemetry ({db_note}): tracking "
                f"{len(students)} students, {len(dormitories)} dorm blocks, {len(rooms)} rooms, {len(applications)} applications, "
                f"{len(complaints)} maintenance tickets, and {len(properties)} properties. "
                f"Models: {self.metrics['nlpModel']} (CV Acc {round(self.metrics['nlpCrossValAccuracy'] * 100, 1)}%), "
                f"Room RandomForestRegressor (R² {self.metrics['allocationR2Score']}), "
                f"Maintenance RandomForestClassifier (Acc {round(self.metrics['maintenanceRiskAccuracy'] * 100, 1)}%)."
            )
            am = (
                f"የPython ML ቀጥታ ሁኔታ ({db_note})፡ {len(students)} ተማሪዎች፣ {len(dormitories)} ዶርሞች፣ {len(complaints)} የጥገና ቲኬቶች እና {len(properties)} ንብረቶች እየተተነተኑ ነው "
                f"(Room R²={self.metrics['allocationR2Score']}, Maintenance Acc={round(self.metrics['maintenanceRiskAccuracy'] * 100, 1)}%)።"
            )
            return en, am

        if intent == "intent_curfew_security":
            en = (
                f"Campus gates across all {len(dormitories)} active dormitory blocks close at 9:30 PM nightly. "
                f"Proctors verify QR Gate Passes live. Emergency Security Desk: +251 46 555 2024 (Hosanna Campus)."
            )
            am = (
                f"በሁሉም {len(dormitories)} የዶርም ብሎኮች መግቢያ በር ምሽት 3:30 (9:30 PM) ይዘጋል:: "
                f"ፕሮክተሮች QR Gate Pass ይቃኛሉ:: የካምፓስ ስልክ፡ +251 46 555 2024።"
            )
            return en, am

        total_occ = sum(int(d.get("occupiedBeds", 0)) for d in dormitories)
        total_cap = sum(int(d.get("totalBeds", 0)) for d in dormitories)
        en = (
            f"Hello! I am Wachemo University's Python scikit-learn ML AI ({source_label_en}): "
            f"{len(students)} students across {len(colleges)} colleges & {len(departments)} departments, "
            f"{total_occ}/{total_cap} dorm beds occupied, {len(properties)} tracked assets, {len(complaints)} maintenance tickets. "
            f"Ask me anything about student stats, free beds, room placement, maintenance, or registration!"
        )
        am = (
            f"ሰላም! እኔ በPython scikit-learn ML የምሰራ የዋቸሞ ዩኒቨርሲቲ ኤአይ ነኝ ({source_label_am}፡ "
            f"{len(students)} ተማሪዎች፣ {total_occ}/{total_cap} የዶርም አልጋዎች፣ {len(properties)} ንብረቶች)። ማንኛውንም ጥያቄ ይጠይቁኝ!"
        )
        return en, am

    def _detect_effective_language(self, query: str, ui_language: str) -> str:
        """Language-sensitive detector: Ethiopic text always yields Amharic; clear English text yields English when UI is English."""
        if re.search(r"[\u1200-\u137F]", query or ""):
            return "am"
        if ui_language == "am":
            return "am"
        return "en"

    def predict_chat(self, query: str, language: str = "en", context: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        clean = (query or "").strip()
        effective_lang = self._detect_effective_language(clean, language)
        snapshot = fetch_snapshot()

        if not clean:
            clean_query = "hello"
        else:
            clean_query = clean.lower()

        probs = self.nlp_pipeline.predict_proba([clean_query])[0]
        classes = list(self.nlp_pipeline.classes_)
        ranked_idx = np.argsort(probs)[::-1]
        best_idx = int(ranked_idx[0])
        best_intent = str(classes[best_idx])
        best_conf = float(probs[best_idx])
        alternatives = [
            {"intent": str(classes[int(i)]), "confidence": round(float(probs[int(i)]), 4)}
            for i in ranked_idx[1:4]
        ]

        if snapshot:
            text_en, text_am = self._answer_from_snapshot(
                clean or "hello", best_intent, best_conf, snapshot, context, "PostgreSQL", "PostgreSQL ዳታቤዝ"
            )
            source = "POSTGRESQL_LIVE"
        else:
            live_snapshot = (context or {}).get("liveData") or {}
            text_en, text_am = self._answer_from_snapshot(
                clean or "hello", best_intent, best_conf, live_snapshot, context, "Campus Registry", "ካምፓስ መዝገብ"
            )
            source = "LIVE_APP_FALLBACK"

        # Log query & response to PostgreSQL AiChatLog for audit & future incremental learning
        if clean and snapshot:
            log_ai_chat(
                query=clean,
                language=effective_lang,
                intent=best_intent,
                confidence=best_conf,
                response=text_am if effective_lang == "am" else text_en,
                model_name=self.metrics.get("nlpModel", "scikit-learn"),
                student_id=(context or {}).get("studentId"),
            )

        action = BASE_INTENTS.get(best_intent, {}).get("action")
        return {
            "intent": best_intent,
            "confidence": round(best_conf, 4),
            "text": text_en,
            "amharicText": text_am,
            "effectiveLanguage": effective_lang,
            "action": action,
            "model": self.metrics.get("nlpModel", "scikit-learn"),
            "dataSource": source,
            "alternatives": alternatives,
        }

    def score_room_candidates(self, student: Dict[str, Any], rooms: Optional[List[Dict[str, Any]]] = None) -> Dict[str, Any]:
        """Score & rank rooms directly from live PostgreSQL Dormitory/Room/Bed tables (or passed rooms)."""
        snapshot = fetch_snapshot()
        gender = str(student.get("gender", "MALE")).upper()

        if (not rooms or len(rooms) == 0) and snapshot:
            allowed_dorm_ids = {
                d["id"]
                for d in snapshot.get("dormitories", [])
                if d.get("genderType") == gender
            }
            rooms = [
                {
                    **r,
                    "dormitoryName": r.get("dormitoryName")
                    or next((d["name"] for d in snapshot["dormitories"] if d["id"] == r["dormitoryId"]), ""),
                }
                for r in snapshot.get("rooms", [])
                if (not allowed_dorm_ids or r.get("dormitoryId") in allowed_dorm_ids)
                and r.get("status") != "MAINTENANCE"
                and r.get("roomType") not in {"PROCTOR", "ISOLATION"}
            ]

        students_by_id = {str(s.get("studentId", "")): s for s in (snapshot or {}).get("students", [])}
        dept_to_college = {str(d.get("name", "")).lower(): str(d.get("collegeName", "")).lower() for d in (snapshot or {}).get("departments", [])}

        special_needs = int(bool(student.get("specialNeeds", False)))
        dept = str(student.get("department", "")).strip().lower()
        batch = str(student.get("batch", "")).replace("Batch", "").replace("batch", "").strip().lower()
        college = str(student.get("college", "")).strip().lower()

        scored: List[Dict[str, Any]] = []
        for room in rooms or []:
            beds = room.get("beds", [])
            avail_beds = [b for b in beds if b.get("status") == "AVAILABLE"]
            if not avail_beds:
                continue

            is_acc = 1 if room.get("roomType") == "ACCESSIBLE" else 0
            floor = int(room.get("floorNumber", 1))
            cap = max(1, int(room.get("capacity", len(beds) or 4)))
            occ = int(room.get("occupiedCount", cap - len(avail_beds)))
            occ_ratio = occ / float(cap)

            sdb_cnt = 0
            sd_cnt = 0
            sc_cnt = 0
            for bed in beds:
                if bed.get("status") != "OCCUPIED":
                    continue
                stu_rec = students_by_id.get(str(bed.get("studentId", "")))
                b_dept = str(bed.get("studentDepartment") or (stu_rec or {}).get("departmentName") or "").strip().lower()
                b_batch = str(bed.get("studentBatch") or (stu_rec or {}).get("batch") or "").replace("Batch", "").replace("batch", "").strip().lower()
                b_college = str(bed.get("studentCollege") or (stu_rec or {}).get("collegeName") or dept_to_college.get(b_dept, "")).strip().lower()
                if dept and b_dept == dept:
                    sd_cnt += 1
                    if batch and b_batch == batch:
                        sdb_cnt += 1
                if college and b_college == college:
                    sc_cnt += 1

            feat = np.array([[special_needs, is_acc, floor, sdb_cnt, sd_cnt, sc_cnt, occ_ratio]], dtype=float)
            ml_score = float(np.clip(self.allocation_model.predict(feat)[0], 1.0, 99.5))

            if special_needs:
                tier = 0 if floor == 1 else 5
                step_label = "Special Case Override (Ground / Accessible)"
            elif sdb_cnt > 0:
                tier = 1
                step_label = "Step 1: Same Department + Same Batch"
            elif sd_cnt > 0:
                tier = 2
                step_label = "Step 2: Same Department"
            elif sc_cnt > 0:
                tier = 3
                step_label = "Step 3: Same College"
            else:
                tier = 4
                step_label = "Step 4: Open Dormitory Cohort Room"

            chosen_bed = avail_beds[0]
            if special_needs:
                lower = [b for b in avail_beds if "lower" in str(b.get("bedNumber", "")).lower()]
                if lower:
                    chosen_bed = lower[0]

            scored.append(
                {
                    "dormitoryId": room.get("dormitoryId"),
                    "dormitoryName": room.get("dormitoryName"),
                    "roomNumber": room.get("roomNumber"),
                    "bedNumber": chosen_bed.get("bedNumber"),
                    "floorNumber": floor,
                    "policyTier": tier,
                    "policyStep": step_label,
                    "mlScore": round(ml_score, 1),
                    "reason": f"{step_label} • PostgreSQL RandomForest Score {round(ml_score, 1)}/100",
                }
            )

        scored.sort(key=lambda r: (r["policyTier"], -r["mlScore"], r["floorNumber"]))
        return {
            "best": scored[0] if scored else None,
            "candidates": scored[:5],
            "model": self.metrics.get("allocationModel"),
            "dataSource": "PostgreSQL" if snapshot else "RequestPayload",
        }

    def classify_complaint_severity(self, description: str, category: str = "") -> Dict[str, Any]:
        combined = f"{category} {description}".strip().lower()
        probs = self.complaint_nlp_model.predict_proba([combined])[0]
        classes = list(self.complaint_nlp_model.classes_)
        best_idx = int(np.argmax(probs))
        return {
            "predictedPriority": str(classes[best_idx]),
            "confidence": round(float(probs[best_idx]), 4),
            "model": self.metrics.get("maintenanceSeverityModel"),
        }

    def predict_maintenance_risks(
        self,
        dormitories: Optional[List[Dict[str, Any]]] = None,
        complaints: Optional[List[Dict[str, Any]]] = None,
    ) -> Dict[str, Any]:
        snapshot = fetch_snapshot()
        db_source = False
        if snapshot:
            if not dormitories:
                dormitories = snapshot.get("dormitories", [])
            if not complaints:
                complaints = snapshot.get("complaints", [])
            db_source = True

        results: List[Dict[str, Any]] = []
        classes = list(self.maintenance_risk_model.classes_)
        high_idx = classes.index("HIGH") if "HIGH" in classes else 0
        med_idx = classes.index("MEDIUM") if "MEDIUM" in classes else 0

        for idx, dorm in enumerate(dormitories or []):
            d_name = str(dorm.get("name", f"Dormitory {idx + 1}"))
            d_am = str(dorm.get("amharicName", d_name))
            total_beds = max(1, int(dorm.get("totalBeds", 100)))
            occ_beds = int(dorm.get("occupiedBeds", 0))
            occ_ratio = min(1.0, occ_beds / float(total_beds))

            dorm_complaints = [
                c for c in (complaints or [])
                if d_name.split(" ")[0].lower() in str(c.get("dormitoryName", "")).lower()
                or d_name.lower() == str(c.get("dormitoryName", "")).lower()
            ]
            urgent_c = sum(1 for c in dorm_complaints if str(c.get("priority", "")).upper() in {"URGENT", "HIGH"})
            plumb_c = sum(1 for c in dorm_complaints if "WATER" in str(c.get("category", "")).upper() or "SANITATION" in str(c.get("category", "")).upper())
            elec_c = sum(1 for c in dorm_complaints if "ELECTR" in str(c.get("category", "")).upper())
            open_c = sum(1 for c in dorm_complaints if str(c.get("status", "")).upper() not in {"COMPLETED", "VERIFIED", "REJECTED"})

            X = np.array([[len(dorm_complaints), urgent_c, plumb_c, elec_c, occ_ratio, open_c]], dtype=float)
            probs = self.maintenance_risk_model.predict_proba(X)[0]
            pred_label = str(self.maintenance_risk_model.predict(X)[0])
            risk_score = int(round(np.clip(probs[high_idx] * 92 + probs[med_idx] * 55 + 15, 10, 98)))

            if plumb_c >= elec_c and plumb_c > 0:
                dominant_cat = "WATER_PLUMBING"
                system_en = "Water, Plumbing & Sanitation"
                system_am = "የውሃ / ቧንቧ ስርዓት"
                rec_en = f"Inspect water lines & flush valves across {d_name} ({open_c} open ticket(s))."
                rec_am = f"በ{d_am} ውስጥ የቧንቧ መስመሮችን አስቀድሞ መፈተሽ"
            elif elec_c > 0:
                dominant_cat = "ELECTRICITY"
                system_en = "Electrical & Lighting Systems"
                system_am = "የኤሌክትሪክና የመብራት መስመር"
                rec_en = f"Audit circuit breakers & lighting feeders in {d_name}."
                rec_am = f"በ{d_am} ውስጥ የኤሌክትሪክ ሰርኪዩት ብሬከሮችን መፈተሽ"
            else:
                dominant_cat = "DOORS_WINDOWS"
                system_en = "General Structural & Facility Check"
                system_am = "አጠቃላይ የህንጻና ክፍል ቁጥጥር"
                rec_en = f"Routine preventive walkthrough for {d_name} ({occ_beds}/{total_beds} beds active)."
                rec_am = f"በ{d_am} ውስጥ መደበኛ የጥገና ምርመራ"

            results.append(
                {
                    "id": dorm.get("id", f"ml-pred-{idx}"),
                    "block": d_name,
                    "blockAm": d_am,
                    "systemEn": system_en,
                    "systemAm": system_am,
                    "risk": risk_score,
                    "riskLevel": pred_label,
                    "confidence": round(float(np.max(probs)), 4),
                    "category": dominant_cat,
                    "signalsAnalyzed": {
                        "activeComplaints": len(dorm_complaints),
                        "openTickets": open_c,
                        "urgentTickets": urgent_c,
                        "occupancyPct": round(occ_ratio * 100, 1),
                    },
                    "analysisEn": (
                        f"Analyzed {len(dorm_complaints)} PostgreSQL ticket(s) ({open_c} open, {urgent_c} urgent/high) "
                        f"and {round(occ_ratio * 100, 1)}% bed occupancy -> {pred_label} risk ({risk_score}%)."
                    ),
                    "analysisAm": (
                        f"ከPostgreSQL የተገኙ {len(dorm_complaints)} ቅሬታዎች ({open_c} ክፍት፣ {urgent_c} አስቸኳይ) እና {round(occ_ratio * 100, 1)}% የአልጋ አጠቃቀም "
                        f"ተተንትነው {risk_score}% ({pred_label}) የስጋት ደረጃ ተሰጥቷል::"
                    ),
                    "recommendationEn": rec_en,
                    "recommendationAm": rec_am,
                }
            )

        results.sort(key=lambda r: -r["risk"])
        return {
            "predictions": results,
            "model": self.metrics.get("maintenanceRiskModel"),
            "dataSource": "PostgreSQL" if db_source else "RequestPayload",
            "evaluatedDormitories": len(results),
            "pythonVersion": platform.python_version(),
        }


def real_db_rows_val(cnt: int) -> int:
    return int(cnt)


ml_suite = PostgresMLSuite()
