# /// script
# requires-python = ">=3.10"
# dependencies = [
#   "Flask==3.0.3",
#   "Flask-Cors==4.0.0",
#   "requests==2.32.5",
#   "python-dotenv==1.0.1",
#   "gunicorn==23.0.0",
# ]
# ///
import argparse
import base64
import copy
import hashlib
import hmac
import importlib.util
import json
import logging
import os
import re
import secrets
import subprocess
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from typing import Any, cast
from urllib.parse import quote, urlparse

# Ensure local module imports resolve regardless of working directory
_APP_DIR_FOR_IMPORTS = os.path.dirname(os.path.abspath(__file__))
if _APP_DIR_FOR_IMPORTS not in sys.path:
    sys.path.insert(0, _APP_DIR_FOR_IMPORTS)
import pricing_engine as _pe

# Integrated runtime dependency manifest (from requirements.txt)
REQUIRED_PACKAGES: tuple[str, ...] = (
    "Flask==3.0.3",
    "Flask-Cors==4.0.0",
    "requests==2.32.5",
    "python-dotenv==1.0.1",
    "gunicorn==23.0.0",
)
_IMPORT_TO_PACKAGE: tuple[tuple[str, str], ...] = (
    ("flask", "Flask==3.0.3"),
    ("flask_cors", "Flask-Cors==4.0.0"),
    ("requests", "requests==2.32.5"),
    ("dotenv", "python-dotenv==1.0.1"),
)


def install_required_packages(packages: tuple[str, ...] | list[str] = REQUIRED_PACKAGES) -> None:
    """Install pinned runtime dependencies (integrated from requirements.txt)."""
    subprocess.check_call([sys.executable, "-m", "pip", "install", *packages])


def _ensure_required_packages() -> None:
    missing = [pkg for mod, pkg in _IMPORT_TO_PACKAGE if importlib.util.find_spec(mod) is None]
    if missing:
        install_required_packages(missing)


_IS_SERVERLESS = bool(os.environ.get("VERCEL") or os.environ.get("AWS_LAMBDA_FUNCTION_NAME"))
_SERVERLESS_TMP_ROOT = os.path.join(os.environ.get("TMPDIR") or "/tmp", "taaraa_agency_brand")

if "--install-deps" in sys.argv:
    install_required_packages()
    sys.exit(0)
if not _IS_SERVERLESS:
    _ensure_required_packages()

import requests
from requests.adapters import HTTPAdapter
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
WORKSPACE_ROOT_DIR = os.path.dirname(BASE_DIR)

# ===========================================================================
# Integrated Unified Identity, QR Association & Env Sync Engine (taaraa_identity)
# ===========================================================================
def _build_embedded_taaraa_identity():
    import types as _types


    import hashlib
    import json
    import os
    import random
    import re
    import uuid
    from datetime import datetime, timezone
    from pathlib import Path
    from typing import Any
    from urllib.parse import parse_qs, urlparse

    _MODULE_DIR = Path(__file__).resolve().parent
    if (_MODULE_DIR / "Agency Brand").is_dir():
        WORKSPACE_ROOT = _MODULE_DIR
        MASTER_ENV_PATH = _MODULE_DIR / "Agency Brand" / ".env"
    elif (_MODULE_DIR.parent / "Agency Brand").is_dir():
        WORKSPACE_ROOT = _MODULE_DIR.parent
        MASTER_ENV_PATH = _MODULE_DIR.parent / "Agency Brand" / ".env"
    else:
        WORKSPACE_ROOT = _MODULE_DIR
        MASTER_ENV_PATH = _MODULE_DIR / ".env"

    SHARED_ENV_KEYS = (
        "SUPABASE_URL",
        "SUPABASE_PUBLISHABLE_KEY",
        "SUPABASE_SECRET_KEY",
        "SUPABASE_JWKS_URL",
        "SUPABASE_BUCKET",
        "SUPABASE_PUBLIC_BASE",
        "SUPABASE_STORAGE_MODE",
        "SUPABASE_DB_TABLE",
        "SUPABASE_MIRROR_TO_BUCKET",
        "OPENAI_API_KEY",
        "IMAGE_REQUEST_API_KEY",
    )

    ROLE_ORDER = ("fabricator", "printer", "logistics", "installer", "proof-runner")

    STAKEHOLDER_PREFIX_BY_ROLE = {
        "agency": "AGY",
        "fabricator": "FAB",
        "printer": "PRN",
        "logistics": "LOG",
        "installer": "INS",
        "proof-runner": "PRF",
    }

    ROLE_LABELS = {
        "agency": "Agency",
        "fabricator": "Fabricator",
        "printer": "Printer",
        "logistics": "Logistics",
        "installer": "Installer",
        "proof-runner": "Proof Runner",
    }

    DEFAULT_QR_DEVICE_ID = "RZMT001"
    DEFAULT_QR_URL_ALIAS = "https://q.me-qr.com/fscso6sw"

    IDENTITY_REGISTRY_RECORDS_PATH = "records/identity_registry.json"
    IDENTITY_REGISTRY_JSONDB_PATH = "json_db/identity_registry.json"
    QR_LOGS_RECORDS_PATH = "records/qr_activation_logs.json"
    QR_LOGS_JSONDB_PATH = "json_db/qr_activation_logs.json"


    def utc_now_iso() -> str:
        return datetime.now(timezone.utc).isoformat()


    def supabase_auth_headers(api_key: str, extra: dict[str, str] | None = None) -> dict[str, str]:
        """
        Build Supabase REST & Storage auth headers (`apikey` + `Authorization: Bearer`).
        Note: Supabase Storage endpoints explicitly require the `Authorization` header.
        """
        key = (api_key or "").strip()
        headers: dict[str, str] = {}
        if key:
            headers["apikey"] = key
            headers["Authorization"] = f"Bearer {key}"
        if extra:
            headers.update(extra)
        return headers


    def _parse_env_file(path: Path) -> dict[str, str]:
        values: dict[str, str] = {}
        if not path.exists():
            return values
        try:
            for raw_line in path.read_text(encoding="utf-8").splitlines():
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, val = line.split("=", 1)
                key = key.strip()
                val = val.strip().strip('"').strip("'")
                if key:
                    values[key] = val
        except Exception:
            pass
        return values


    def load_unified_env(module_env_path: Path | str | None = None, default_port: int | None = None) -> dict[str, str]:
        """
        Load Agency Brand/.env FIRST as the single source of truth for Supabase DB,
        Storage, OpenAI, and Image Request keys, then load module-specific overrides
        (PORT, peer URLs, BOARD_ID, QR_ACTIVATION_*) without overriding shared DB keys.
        """
        loaded: dict[str, str] = {}
        master_vals = _parse_env_file(MASTER_ENV_PATH)
        for k, v in master_vals.items():
            if k == "PORT":
                continue
            if k in SHARED_ENV_KEYS:
                if v:
                    os.environ[k] = v
                    loaded[k] = v
            elif v:
                os.environ.setdefault(k, v)
                loaded.setdefault(k, v)

        if module_env_path:
            mod_vals = _parse_env_file(Path(module_env_path))
            for k, v in mod_vals.items():
                if k in SHARED_ENV_KEYS and k in master_vals and master_vals[k]:
                    # Keep master DB/shared config authoritative
                    continue
                if k == "PORT":
                    if v:
                        os.environ["PORT"] = v
                        loaded["PORT"] = v
                elif v or k not in os.environ:
                    os.environ[k] = v
                    loaded[k] = v

        if default_port is not None and not os.environ.get("PORT"):
            os.environ["PORT"] = str(default_port)
            loaded["PORT"] = str(default_port)

        # Ensure standard cross-module URLs exist
        os.environ.setdefault("MAIN_APP_URL", "http://127.0.0.1:5000")
        os.environ.setdefault("BOARD_SITE_URL", "http://127.0.0.1:5001")
        os.environ.setdefault("STAKEHOLDERS_APP_URL", "http://127.0.0.1:5002")
        os.environ.setdefault("PROOF_RUNNER_URL", "http://127.0.0.1:5003")
        return loaded


    def normalize_id(value: Any) -> str:
        return re.sub(r"\s+", "", str(value or "").strip()).upper()


    def canonical_role(role: Any) -> str:
        r = str(role or "").strip().lower().replace("_", "-").replace(" ", "-")
        aliases = {
            "fab": "fabricator",
            "fabricators": "fabricator",
            "print": "printer",
            "printers": "printer",
            "prn": "printer",
            "log": "logistics",
            "logistic": "logistics",
            "inst": "installer",
            "installers": "installer",
            "ins": "installer",
            "proof": "proof-runner",
            "proofrunner": "proof-runner",
            "proof-runners": "proof-runner",
            "prf": "proof-runner",
            "agency": "agency",
        }
        return aliases.get(r, r)


    def canonical_job_code(campaign_id: Any, existing_job_code: Any = "") -> str:
        cid = str(campaign_id or "").strip().upper()
        if cid:
            tail = cid[4:] if cid.startswith("CMP-") else cid
            tail = re.sub(r"^JOB-", "", tail)
            return f"JOB-{tail}"
        raw = str(existing_job_code or "").strip().upper()
        if raw:
            raw = re.sub(r"^JOB-(?:FAB|PRN|LOG|INS|PRF|CMP)-", "JOB-", raw)
            return raw if raw.startswith("JOB-") else f"JOB-{raw}"
        return f"JOB-{uuid.uuid4().hex[:8].upper()}"


    def generate_permanent_agency_id(existing_ids: set[str] | list[str] | None = None) -> str:
        taken = {normalize_id(x) for x in (existing_ids or []) if x}
        for _ in range(50):
            candidate = f"AGY-{random.randint(1000, 9999)}-{random.randint(1000, 9999)}"
            if candidate not in taken:
                return candidate
        return f"AGY-{uuid.uuid4().hex[:4].upper()}-{uuid.uuid4().hex[:4].upper()}"


    def generate_stakeholder_id(role: str = "agency", existing_ids: set[str] | list[str] | None = None) -> str:
        r = canonical_role(role) or "agency"
        prefix = STAKEHOLDER_PREFIX_BY_ROLE.get(r, "STK")
        taken = {normalize_id(x) for x in (existing_ids or []) if x}
        for _ in range(80):
            candidate = f"STK-{prefix}-{random.randint(10000, 99999)}"
            if candidate not in taken:
                return candidate
        return f"STK-{prefix}-{uuid.uuid4().hex[:5].upper()}"


    def generate_campaign_id(existing_ids: set[str] | list[str] | None = None) -> str:
        taken = {normalize_id(x) for x in (existing_ids or []) if x}
        for _ in range(50):
            candidate = f"CMP-{uuid.uuid4().hex[:8].upper()}"
            if candidate not in taken:
                return candidate
        return f"CMP-{uuid.uuid4().hex[:8].upper()}"


    def generate_qr_id(campaign_id: str, device_id: str = DEFAULT_QR_DEVICE_ID) -> str:
        cid = normalize_id(campaign_id)
        tail = cid[4:] if cid.startswith("CMP-") else (cid or uuid.uuid4().hex[:8].upper())
        dev = normalize_id(device_id) or DEFAULT_QR_DEVICE_ID
        return f"QR-{dev}-{tail}"


    def build_qr_payload(
        *,
        agency_id: str,
        campaign_id: str,
        stakeholder_id: str = "",
        agency_stakeholder_id: str = "",
        device_id: str = DEFAULT_QR_DEVICE_ID,
        qr_id: str = "",
    ) -> str:
        """Compact human-readable + machine-parseable QR payload string."""
        dev = normalize_id(device_id) or DEFAULT_QR_DEVICE_ID
        cid = normalize_id(campaign_id)
        aid = normalize_id(agency_id)
        sid = normalize_id(stakeholder_id)
        asid = normalize_id(agency_stakeholder_id)
        qid = normalize_id(qr_id) or generate_qr_id(cid, dev)
        parts = [f"TAARAA", f"QR:{qid}", f"DEV:{dev}"]
        if aid:
            parts.append(f"AGY:{aid}")
        if cid:
            parts.append(f"CMP:{cid}")
        if sid:
            parts.append(f"STK:{sid}")
        if asid:
            parts.append(f"ASTK:{asid}")
        return "|".join(parts)


    def parse_qr_payload(raw_qr: Any) -> dict[str, str]:
        """
        Parse any scanned QR value:
          - Structured Taara OS payload: TAARAA|QR:...|DEV:RZMT001|AGY:AGY-...|CMP:CMP-...|STK:STK-PRF-...
          - JSON payload: {"device_id":"RZMT001","agencyId":"...","campaignId":"...","stakeholderId":"..."}
          - URL with query params or Me-QR hardware alias (https://q.me-qr.com/fscso6sw -> RZMT001)
          - Plain device ID (RZMT001)
        """
        raw = str(raw_qr or "").strip()
        out = {
            "raw": raw,
            "qrId": "",
            "deviceId": "",
            "agencyId": "",
            "campaignId": "",
            "stakeholderId": "",
            "agencyStakeholderId": "",
        }
        if not raw:
            return out

        # 1. Structured pipe format
        if raw.upper().startswith("TAARAA|"):
            for seg in raw.split("|")[1:]:
                if ":" not in seg:
                    continue
                k, v = seg.split(":", 1)
                ku = k.strip().upper()
                vu = normalize_id(v)
                if ku in ("QR", "QRID", "QR_ID"):
                    out["qrId"] = vu
                elif ku in ("DEV", "DEVICE", "DEVICE_ID", "BOARD"):
                    out["deviceId"] = vu
                elif ku in ("AGY", "AGENCY", "AGENCY_ID", "AGENCYID"):
                    out["agencyId"] = vu
                elif ku in ("CMP", "CAMPAIGN", "CAMPAIGN_ID", "CAMPAIGNID"):
                    out["campaignId"] = vu
                elif ku in ("STK", "STAKEHOLDER", "STAKEHOLDER_ID", "STAKEHOLDERID"):
                    out["stakeholderId"] = vu
                elif ku in ("ASTK", "AGENCY_STK", "AGENCY_STAKEHOLDER_ID"):
                    out["agencyStakeholderId"] = vu
            return out

        # 2. JSON format
        if raw.startswith("{") and raw.endswith("}"):
            try:
                obj = json.loads(raw)
                if isinstance(obj, dict):
                    out["qrId"] = normalize_id(obj.get("qrId") or obj.get("qr_id") or "")
                    out["deviceId"] = normalize_id(
                        obj.get("device_id") or obj.get("deviceId") or obj.get("box_id") or obj.get("id") or ""
                    )
                    out["agencyId"] = normalize_id(obj.get("agencyId") or obj.get("agency_id") or obj.get("agencyCode") or "")
                    out["campaignId"] = normalize_id(obj.get("campaignId") or obj.get("campaign_id") or "")
                    out["stakeholderId"] = normalize_id(
                        obj.get("stakeholderId") or obj.get("stakeholder_id") or obj.get("nizamId") or ""
                    )
                    out["agencyStakeholderId"] = normalize_id(obj.get("agencyStakeholderId") or "")
                    return out
            except Exception:
                pass

        # 3. URL query params & hardware Me-QR alias
        low = raw.lower()
        if "q.me-qr.com/fscso6sw" in low or low.strip("/") == "fscso6sw":
            out["deviceId"] = DEFAULT_QR_DEVICE_ID
            return out

        if low.startswith("http://") or low.startswith("https://"):
            try:
                parsed = urlparse(raw)
                qs = parse_qs(parsed.query)
                for key in ("device_id", "deviceId", "device", "box", "id"):
                    if qs.get(key):
                        out["deviceId"] = normalize_id(qs[key][0])
                        break
                for key in ("agencyId", "agency_id", "agencyCode"):
                    if qs.get(key):
                        out["agencyId"] = normalize_id(qs[key][0])
                        break
                for key in ("campaignId", "campaign_id", "cid"):
                    if qs.get(key):
                        out["campaignId"] = normalize_id(qs[key][0])
                        break
                for key in ("stakeholderId", "stakeholder_id", "stk"):
                    if qs.get(key):
                        out["stakeholderId"] = normalize_id(qs[key][0])
                        break
                for key in ("qrId", "qr_id"):
                    if qs.get(key):
                        out["qrId"] = normalize_id(qs[key][0])
                        break
            except Exception:
                pass

        # 4. Regex fallback for device ID / CMP / AGY / STK anywhere in raw text
        if not out["deviceId"]:
            m = re.search(r"\b(RZMT[A-Z0-9_-]{2,})\b", raw, flags=re.IGNORECASE)
            if m:
                out["deviceId"] = normalize_id(m.group(1))
        if not out["campaignId"]:
            m = re.search(r"\b(CMP-[A-Z0-9_-]{3,})\b", raw, flags=re.IGNORECASE)
            if m:
                out["campaignId"] = normalize_id(m.group(1))
        if not out["agencyId"]:
            m = re.search(r"\b((?:NIZAM-)?AGY-[A-Z0-9-]{4,})\b", raw, flags=re.IGNORECASE)
            if m:
                out["agencyId"] = normalize_id(m.group(1))
        if not out["stakeholderId"]:
            m = re.search(r"\b(STK-[A-Z]{2,4}-[A-Z0-9]{4,})\b", raw, flags=re.IGNORECASE)
            if m:
                out["stakeholderId"] = normalize_id(m.group(1))
        return out


    def empty_identity_registry() -> dict[str, Any]:
        return {
            "version": 1,
            "agencies": {},       # agencyId -> {agencyId, agencyStakeholderId, name, email, ...}
            "stakeholders": {},   # stakeholderId -> {stakeholderId, role, email, businessName, agencyId, agencyName, campaignIds: [...]}
            "campaigns": {},      # campaignId -> {campaignId, jobCode, name, brand, agencyId, agencyName, agencyStakeholderId, stakeholderLinks: {...}, qrBinding: {...}, matchStatus: ...}
            "qrBindings": {},     # qrId or campaignId -> {qrId, deviceId, qrCode, qrPayload, agencyId, campaignId, stakeholderId, verified, matchStatus, lastScanAt, capturedImageUrl}
            "updatedAt": utc_now_iso(),
        }


    def ensure_agency_record_ids(account: dict[str, Any], existing_agency_ids: set[str], existing_stk_ids: set[str]) -> dict[str, Any]:
        """Ensure an agency account has both a permanent Agency ID and an Agency Stakeholder ID."""
        acc = dict(account or {})
        agency_profile = dict(acc.get("agency") or {})

        agency_id = normalize_id(
            acc.get("agencyId")
            or acc.get("code")
            or agency_profile.get("agencyId")
            or agency_profile.get("code")
            or agency_profile.get("nizamId")
        )
        if not agency_id:
            agency_id = generate_permanent_agency_id(existing_agency_ids)
        existing_agency_ids.add(agency_id)

        agency_stk_id = normalize_id(
            acc.get("agencyStakeholderId")
            or acc.get("stakeholderId")
            or agency_profile.get("agencyStakeholderId")
            or agency_profile.get("stakeholderId")
        )
        if not agency_stk_id or not agency_stk_id.startswith("STK-"):
            # Deterministic stable ID for legacy agency accounts lacking agencyStakeholderId
            seed = f"AGY_STK:{agency_id}"
            num = 10000 + (int(hashlib.sha256(seed.encode("utf-8")).hexdigest()[:8], 16) % 90000)
            agency_stk_id = f"STK-AGY-{num}"
            if agency_stk_id in existing_stk_ids:
                agency_stk_id = generate_stakeholder_id("agency", existing_stk_ids)
        existing_stk_ids.add(agency_stk_id)

        acc["agencyId"] = agency_id
        acc["code"] = agency_id
        acc["agencyStakeholderId"] = agency_stk_id
        acc["stakeholderId"] = agency_stk_id

        agency_profile["agencyId"] = agency_id
        agency_profile["code"] = agency_id
        agency_profile["nizamId"] = agency_id
        agency_profile["agencyStakeholderId"] = agency_stk_id
        agency_profile["stakeholderId"] = agency_stk_id
        acc["agency"] = agency_profile
        return acc


    def ensure_stakeholder_user_ids(user: dict[str, Any], existing_stk_ids: set[str]) -> dict[str, Any]:
        """Ensure a stakeholder account has a permanent STK-<ROLE>-XXXXX ID and agency link fields."""
        u = dict(user or {})
        role = canonical_role(u.get("role") or "printer")
        if role not in ROLE_ORDER:
            role = "printer"
        sid = normalize_id(u.get("stakeholderId") or "")
        if not sid or not sid.startswith("STK-"):
            # Check if nizamId is already a STK-* id
            nid = normalize_id(u.get("nizamId") or "")
            if nid.startswith("STK-"):
                sid = nid
            else:
                # Deterministic stable ID for legacy stakeholder records lacking stakeholderId
                prefix = STAKEHOLDER_PREFIX_BY_ROLE.get(role, "STK")
                seed = f"STK:{role}:{str(u.get('email') or nid or u.get('businessName') or '').strip().lower()}"
                num = 10000 + (int(hashlib.sha256(seed.encode("utf-8")).hexdigest()[:8], 16) % 90000)
                sid = f"STK-{prefix}-{num}"
                if sid in existing_stk_ids:
                    sid = generate_stakeholder_id(role, existing_stk_ids)
        existing_stk_ids.add(sid)

        u["role"] = role
        u["stakeholderId"] = sid
        if not u.get("nizamId"):
            u["nizamId"] = sid
        u["agencyId"] = normalize_id(u.get("agencyId") or u.get("agencyCode") or "")
        u["agencyCode"] = u["agencyId"]
        u["agencyName"] = str(u.get("agencyName") or "").strip()
        u["agencyStakeholderId"] = normalize_id(u.get("agencyStakeholderId") or "")
        return u


    def resolve_campaign_identity_links(
        campaign: dict[str, Any],
        *,
        agencies: list[dict[str, Any]] | None = None,
        stakeholder_users: list[dict[str, Any]] | None = None,
        qr_logs: list[dict[str, Any]] | None = None,
        existing_registry: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """
        Build the canonical 3-module identity & QR link bundle for a campaign:
          Agency Permanent ID  <->  Campaign ID  <->  Stakeholder IDs (5 roles)  <->  QR Code
        """
        camp = dict(campaign or {})
        cid = normalize_id(camp.get("id") or camp.get("campaignId") or "")
        if not cid:
            cid = generate_campaign_id()
        jcode = canonical_job_code(cid, camp.get("jobCode") or "")

        # 1. Resolve Agency Permanent ID & Agency Stakeholder ID
        agency_list = [a for a in (agencies or []) if isinstance(a, dict)]
        raw_aid = normalize_id(
            camp.get("agencyId")
            or camp.get("agencyCode")
            or (camp.get("agencyDetails") or {}).get("agencyId")
            or (camp.get("agencyDetails") or {}).get("code")
            or ""
        )
        raw_aname = str(camp.get("agencyName") or (camp.get("agencyDetails") or {}).get("name") or "").strip()
        matched_agency: dict[str, Any] | None = None
        for a in agency_list:
            a_id = normalize_id(a.get("agencyId") or a.get("code") or (a.get("agency") or {}).get("code") or "")
            a_name = str(a.get("name") or a.get("label") or (a.get("agency") or {}).get("name") or "").strip()
            if raw_aid and a_id and a_id == raw_aid:
                matched_agency = a
                break
            if not raw_aid and raw_aname and a_name.lower() == raw_aname.lower():
                matched_agency = a
                break
        if not matched_agency and agency_list and (not raw_aid or raw_aid == "AGY-4827-1936"):
            matched_agency = agency_list[-1]

        agency_id = raw_aid
        agency_name = raw_aname
        agency_stk_id = normalize_id(
            camp.get("agencyStakeholderId")
            or (camp.get("agencyDetails") or {}).get("agencyStakeholderId")
            or ""
        )
        if matched_agency:
            ap = matched_agency.get("agency") if isinstance(matched_agency.get("agency"), dict) else {}
            agency_id = normalize_id(matched_agency.get("agencyId") or matched_agency.get("code") or ap.get("code") or agency_id)
            agency_name = str(matched_agency.get("name") or matched_agency.get("label") or ap.get("name") or agency_name).strip()
            agency_stk_id = normalize_id(
                matched_agency.get("agencyStakeholderId")
                or matched_agency.get("stakeholderId")
                or ap.get("agencyStakeholderId")
                or agency_stk_id
            )

        if not agency_id:
            agency_id = "AGY-4827-1936"
        if not agency_name:
            agency_name = "Kraft Media Solutions"
        if not agency_stk_id:
            # Deterministic fallback derived from agency_id so it stays stable
            digits = re.sub(r"[^0-9]", "", agency_id)
            suffix = (digits[-5:] if len(digits) >= 5 else digits.ljust(5, "0")) or "10001"
            agency_stk_id = f"STK-AGY-{suffix}"

        # 2. Resolve Stakeholder IDs per role (prefer stakeholders linked to this agency_id)
        users = [u for u in (stakeholder_users or []) if isinstance(u, dict)]
        existing_links = camp.get("stakeholderLinks") if isinstance(camp.get("stakeholderLinks"), dict) else {}
        reg_camp = {}
        if isinstance(existing_registry, dict) and isinstance(existing_registry.get("campaigns"), dict):
            reg_camp = existing_registry["campaigns"].get(cid) or {}
        reg_links = reg_camp.get("stakeholderLinks") if isinstance(reg_camp.get("stakeholderLinks"), dict) else {}

        stakeholder_links: dict[str, dict[str, Any]] = {}
        for role in ROLE_ORDER:
            prior = existing_links.get(role) if isinstance(existing_links.get(role), dict) else {}
            if not prior and isinstance(reg_links.get(role), dict):
                prior = reg_links.get(role) or {}

            role_users = [u for u in users if canonical_role(u.get("role")) == role]
            # Prefer explicit stakeholderId on campaign -> agency-matched user -> latest registered user
            chosen_user = None
            prior_sid = normalize_id(prior.get("stakeholderId") or "")
            if prior_sid:
                for u in role_users:
                    if normalize_id(u.get("stakeholderId")) == prior_sid:
                        chosen_user = u
                        break
            if not chosen_user and agency_id:
                for u in reversed(role_users):
                    if normalize_id(u.get("agencyId") or u.get("agencyCode") or "") == agency_id:
                        chosen_user = u
                        break
            if not chosen_user and role_users:
                chosen_user = role_users[-1]

            if chosen_user:
                sid = normalize_id(chosen_user.get("stakeholderId") or chosen_user.get("nizamId") or "")
                u_aid = normalize_id(chosen_user.get("agencyId") or chosen_user.get("agencyCode") or "")
                agency_matched = bool(agency_id and (not u_aid or u_aid == agency_id))
                stakeholder_links[role] = {
                    "role": role,
                    "label": ROLE_LABELS.get(role, role.title()),
                    "stakeholderId": sid,
                    "nizamId": str(chosen_user.get("nizamId") or sid),
                    "businessName": str(chosen_user.get("businessName") or chosen_user.get("label") or ROLE_LABELS.get(role, role)).strip(),
                    "email": str(chosen_user.get("email") or "").strip().lower(),
                    "agencyId": u_aid or agency_id,
                    "campaignId": cid,
                    "registered": True,
                    "agencyMatched": agency_matched,
                }
            elif prior_sid:
                stakeholder_links[role] = {
                    "role": role,
                    "label": ROLE_LABELS.get(role, role.title()),
                    "stakeholderId": prior_sid,
                    "nizamId": str(prior.get("nizamId") or prior_sid),
                    "businessName": str(prior.get("businessName") or ROLE_LABELS.get(role, role)).strip(),
                    "email": str(prior.get("email") or "").strip().lower(),
                    "agencyId": normalize_id(prior.get("agencyId") or agency_id),
                    "campaignId": cid,
                    "registered": bool(prior.get("registered", True)),
                    "agencyMatched": normalize_id(prior.get("agencyId") or agency_id) == agency_id,
                }
            else:
                stakeholder_links[role] = {
                    "role": role,
                    "label": ROLE_LABELS.get(role, role.title()),
                    "stakeholderId": "",
                    "nizamId": "",
                    "businessName": "",
                    "email": "",
                    "agencyId": agency_id,
                    "campaignId": cid,
                    "registered": False,
                    "agencyMatched": False,
                }

        # 3. Resolve QR Binding & Match with QR Activation Logs
        existing_qr = camp.get("qrBinding") if isinstance(camp.get("qrBinding"), dict) else {}
        if not existing_qr and isinstance(reg_camp.get("qrBinding"), dict):
            existing_qr = reg_camp.get("qrBinding") or {}

        device_id = normalize_id(
            existing_qr.get("deviceId")
            or existing_qr.get("device_id")
            or camp.get("qrDeviceId")
            or DEFAULT_QR_DEVICE_ID
        ) or DEFAULT_QR_DEVICE_ID
        qr_id = normalize_id(existing_qr.get("qrId") or "") or generate_qr_id(cid, device_id)
        pr_stk_id = stakeholder_links["proof-runner"].get("stakeholderId") or ""
        primary_stk_id = pr_stk_id or next(
            (stakeholder_links[r]["stakeholderId"] for r in ROLE_ORDER if stakeholder_links[r].get("stakeholderId")),
            agency_stk_id,
        )

        qr_payload = build_qr_payload(
            agency_id=agency_id,
            campaign_id=cid,
            stakeholder_id=pr_stk_id or primary_stk_id,
            agency_stakeholder_id=agency_stk_id,
            device_id=device_id,
            qr_id=qr_id,
        )

        # Find matching QR activation logs for this campaign
        camp_qr_logs: list[dict[str, Any]] = []
        for entry in (qr_logs or []):
            if not isinstance(entry, dict):
                continue
            ecid = normalize_id(entry.get("campaignId") or "")
            ejob = normalize_id(entry.get("jobCode") or "")
            if (ecid and ecid == cid) or (ejob and ejob == jcode):
                camp_qr_logs.append(entry)

        latest_qr = camp_qr_logs[0] if camp_qr_logs else None
        qr_verified = bool(existing_qr.get("verified"))
        qr_status = str(existing_qr.get("status") or "LINKED")
        last_scan_at = str(existing_qr.get("lastScanAt") or "")
        captured_url = str(existing_qr.get("capturedImageUrl") or "")
        scanned_by_stk = normalize_id(existing_qr.get("verifiedStakeholderId") or pr_stk_id)
        last_request_id = str(existing_qr.get("lastRequestId") or "")
        if latest_qr:
            qr_status = str(latest_qr.get("status") or qr_status)
            last_scan_at = str(latest_qr.get("timestamp") or latest_qr.get("createdAt") or last_scan_at)
            last_request_id = str(latest_qr.get("request_id") or last_request_id)
            if latest_qr.get("capturedImageUrl"):
                captured_url = str(latest_qr.get("capturedImageUrl"))
            if latest_qr.get("stakeholderId"):
                scanned_by_stk = normalize_id(latest_qr.get("stakeholderId"))
            if latest_qr.get("success") or str(latest_qr.get("status") or "").upper() in ("SUCCESS", "PROCESSING", "TRIGGERED"):
                qr_verified = True

        linked_count = sum(1 for r in ROLE_ORDER if stakeholder_links[r].get("stakeholderId"))
        agency_matched_count = sum(1 for r in ROLE_ORDER if stakeholder_links[r].get("agencyMatched"))

        if agency_id and cid and linked_count > 0 and qr_verified:
            match_status = "VERIFIED_MATCH"
        elif agency_id and cid and linked_count > 0:
            match_status = "LINKED"
        elif agency_id and cid:
            match_status = "AGENCY_CAMPAIGN_LINKED"
        else:
            match_status = "PENDING"

        qr_binding = {
            "qrId": qr_id,
            "deviceId": device_id,
            "hardwareQrUrl": DEFAULT_QR_URL_ALIAS,
            "qrCode": str(existing_qr.get("qrCode") or (latest_qr.get("qr_code") if latest_qr else "") or DEFAULT_QR_URL_ALIAS),
            "qrPayload": qr_payload,
            "agencyId": agency_id,
            "agencyName": agency_name,
            "agencyStakeholderId": agency_stk_id,
            "campaignId": cid,
            "jobCode": jcode,
            "stakeholderId": pr_stk_id or primary_stk_id,
            "proofRunnerStakeholderId": pr_stk_id,
            "verifiedStakeholderId": scanned_by_stk,
            "verified": qr_verified,
            "status": qr_status,
            "matchStatus": match_status,
            "lastRequestId": last_request_id,
            "lastScanAt": last_scan_at,
            "capturedImageUrl": captured_url,
            "scanCount": len(camp_qr_logs),
            "updatedAt": str(existing_qr.get("updatedAt") or last_scan_at or camp.get("updatedAt") or ""),
        }

        stakeholder_ids_list = [
            stakeholder_links[r]["stakeholderId"]
            for r in ROLE_ORDER
            if stakeholder_links[r].get("stakeholderId")
        ]

        return {
            "campaignId": cid,
            "jobCode": jcode,
            "agencyId": agency_id,
            "agencyCode": agency_id,
            "agencyName": agency_name,
            "agencyStakeholderId": agency_stk_id,
            "stakeholderLinks": stakeholder_links,
            "stakeholderIds": stakeholder_ids_list,
            "linkedStakeholderCount": linked_count,
            "agencyMatchedStakeholderCount": agency_matched_count,
            "qrBinding": qr_binding,
            "identityMatch": {
                "status": match_status,
                "agencyLinked": bool(agency_id),
                "campaignLinked": bool(cid),
                "stakeholdersLinked": linked_count,
                "totalRoles": len(ROLE_ORDER),
                "qrLinked": True,
                "qrVerified": qr_verified,
                "threeModuleLinked": bool(agency_id and cid and linked_count > 0),
            },
        }


    def verify_qr_identity_match(
        *,
        campaign: dict[str, Any] | None,
        scanned_qr: str,
        device_id: str,
        agency_id: str = "",
        campaign_id: str = "",
        stakeholder_id: str = "",
        stakeholder_role: str = "proof-runner",
        stakeholder_users: list[dict[str, Any]] | None = None,
    ) -> dict[str, Any]:
        """
        Verify that a QR scan matches Agency ID + Campaign ID + Stakeholder ID + QR Device.
        Returns a detailed verification summary persisted across all modules.
        """
        parsed = parse_qr_payload(scanned_qr)
        req_cid = normalize_id(campaign_id or parsed.get("campaignId") or (campaign or {}).get("id") or "")
        req_aid = normalize_id(agency_id or parsed.get("agencyId") or "")
        req_sid = normalize_id(stakeholder_id or parsed.get("stakeholderId") or "")
        req_dev = normalize_id(device_id or parsed.get("deviceId") or DEFAULT_QR_DEVICE_ID) or DEFAULT_QR_DEVICE_ID

        camp_cid = normalize_id((campaign or {}).get("id") or (campaign or {}).get("campaignId") or "")
        camp_aid = normalize_id((campaign or {}).get("agencyId") or (campaign or {}).get("agencyCode") or "")
        camp_aname = str((campaign or {}).get("agencyName") or "").strip()
        camp_astk = normalize_id((campaign or {}).get("agencyStakeholderId") or "")
        camp_qr = (campaign or {}).get("qrBinding") if isinstance((campaign or {}).get("qrBinding"), dict) else {}
        expected_dev = normalize_id(camp_qr.get("deviceId") or DEFAULT_QR_DEVICE_ID) or DEFAULT_QR_DEVICE_ID
        expected_qr_id = normalize_id(camp_qr.get("qrId") or "") or (generate_qr_id(camp_cid or req_cid, expected_dev) if (camp_cid or req_cid) else "")

        # Lookup registered stakeholder user
        matched_user = None
        for u in (stakeholder_users or []):
            if not isinstance(u, dict):
                continue
            if req_sid and normalize_id(u.get("stakeholderId") or u.get("nizamId") or "") == req_sid:
                matched_user = u
                break

        user_aid = normalize_id((matched_user or {}).get("agencyId") or (matched_user or {}).get("agencyCode") or "")
        effective_aid = req_aid or user_aid or camp_aid

        campaign_matched = bool(camp_cid and req_cid and camp_cid == req_cid)
        if parsed.get("campaignId") and camp_cid and parsed["campaignId"] != camp_cid:
            campaign_matched = False

        agency_matched = bool(camp_aid and effective_aid and camp_aid == effective_aid)
        if parsed.get("agencyId") and camp_aid and parsed["agencyId"] != camp_aid:
            agency_matched = False

        # Check stakeholder link against campaign + registered user
        camp_links = (campaign or {}).get("stakeholderLinks") if isinstance((campaign or {}).get("stakeholderLinks"), dict) else {}
        role_link = camp_links.get(canonical_role(stakeholder_role)) if isinstance(camp_links.get(canonical_role(stakeholder_role)), dict) else {}
        expected_sid = normalize_id(role_link.get("stakeholderId") or camp_qr.get("proofRunnerStakeholderId") or "")

        stakeholder_matched = False
        if req_sid:
            if not expected_sid or expected_sid == req_sid:
                stakeholder_matched = True
            if parsed.get("stakeholderId") and parsed["stakeholderId"] != req_sid:
                stakeholder_matched = False

        qr_matched = bool(req_dev and (req_dev == expected_dev or expected_dev == DEFAULT_QR_DEVICE_ID))
        if parsed.get("qrId") and expected_qr_id and parsed["qrId"] != expected_qr_id:
            qr_matched = False

        all_matched = bool(campaign_matched and agency_matched and stakeholder_matched and qr_matched)
        mismatches: list[str] = []
        if not campaign_matched:
            mismatches.append(f"Campaign mismatch (expected {camp_cid or 'unknown'}, got {req_cid or 'none'})")
        if not agency_matched:
            mismatches.append(f"Agency mismatch (expected {camp_aid or 'unknown'}, got {effective_aid or 'none'})")
        if not stakeholder_matched:
            mismatches.append(f"Stakeholder mismatch (expected {expected_sid or 'registered STK ID'}, got {req_sid or 'none'})")
        if not qr_matched:
            mismatches.append(f"QR Device mismatch (expected {expected_dev}, got {req_dev})")

        status = "MATCHED" if all_matched else ("PARTIAL" if (campaign_matched and qr_matched) else "MISMATCH")
        return {
            "matched": all_matched,
            "status": status,
            "agencyId": camp_aid or effective_aid,
            "agencyName": camp_aname,
            "agencyStakeholderId": camp_astk,
            "campaignId": camp_cid or req_cid,
            "jobCode": canonical_job_code(camp_cid or req_cid),
            "stakeholderId": req_sid or expected_sid,
            "expectedStakeholderId": expected_sid,
            "qrId": expected_qr_id,
            "deviceId": req_dev,
            "expectedDeviceId": expected_dev,
            "checks": {
                "agencyMatched": agency_matched,
                "campaignMatched": campaign_matched,
                "stakeholderMatched": stakeholder_matched,
                "qrMatched": qr_matched,
            },
            "mismatches": mismatches,
            "parsedQr": parsed,
            "verifiedAt": utc_now_iso(),
        }


    def rebuild_identity_registry(
        *,
        agency_accounts: list[dict[str, Any]] | None = None,
        workspace_agencies: list[dict[str, Any]] | None = None,
        stakeholder_users: list[dict[str, Any]] | None = None,
        campaigns: list[dict[str, Any]] | None = None,
        qr_logs: list[dict[str, Any]] | None = None,
        existing_registry: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Build a complete, consistent identity_registry.json document across all 4 modules."""
        reg = empty_identity_registry()
        if isinstance(existing_registry, dict):
            reg["version"] = int(existing_registry.get("version") or 1) + 1

        # Combine agency accounts + workspace agencies
        combined_agencies: list[dict[str, Any]] = []
        seen_aids: set[str] = set()
        existing_stk_ids: set[str] = set()
        for a in (agency_accounts or []):
            if not isinstance(a, dict):
                continue
            fixed = ensure_agency_record_ids(a, seen_aids, existing_stk_ids)
            combined_agencies.append(fixed)
            aid = fixed["agencyId"]
            ap = fixed.get("agency") or {}
            reg["agencies"][aid] = {
                "agencyId": aid,
                "agencyStakeholderId": fixed["agencyStakeholderId"],
                "name": str(ap.get("name") or fixed.get("label") or "").strip(),
                "business": str(ap.get("business") or "OOH Media Agency").strip(),
                "email": str(fixed.get("email") or ap.get("email") or "").strip().lower(),
                "mobile": str(ap.get("mobile") or "").strip(),
                "gst": str(ap.get("gst") or "").strip(),
                "address": str(ap.get("address") or "").strip(),
                "createdAt": fixed.get("createdAt") or utc_now_iso(),
            }
        for a in (workspace_agencies or []):
            if not isinstance(a, dict):
                continue
            aid = normalize_id(a.get("agencyId") or a.get("nizamId") or a.get("code") or "")
            if aid and aid not in reg["agencies"]:
                astk = normalize_id(a.get("agencyStakeholderId") or a.get("stakeholderId") or "")
                if not astk or not astk.startswith("STK-"):
                    prev_ag = ((existing_registry or {}).get("agencies") or {}).get(aid) if isinstance(existing_registry, dict) else None
                    prev_astk = normalize_id((prev_ag or {}).get("agencyStakeholderId") or "")
                    if prev_astk and prev_astk.startswith("STK-"):
                        astk = prev_astk
                    else:
                        seed = f"AGY_STK:{aid}"
                        num = 10000 + (int(hashlib.sha256(seed.encode("utf-8")).hexdigest()[:8], 16) % 90000)
                        astk = f"STK-AGY-{num}"
                        if astk in existing_stk_ids:
                            astk = generate_stakeholder_id("agency", existing_stk_ids)
                existing_stk_ids.add(astk)
                entry = {
                    "agencyId": aid,
                    "agencyStakeholderId": astk,
                    "name": str(a.get("name") or "").strip(),
                    "business": str(a.get("business") or "OOH Media Agency").strip(),
                    "email": str(a.get("email") or "").strip().lower(),
                    "mobile": str(a.get("mobile") or a.get("phone") or "").strip(),
                    "gst": str(a.get("gst") or "").strip(),
                    "address": str(a.get("address") or a.get("city") or "").strip(),
                    "createdAt": str(a.get("createdAt") or ""),
                }
                reg["agencies"][aid] = entry
                combined_agencies.append(entry)

        # Normalize stakeholder users
        normalized_users: list[dict[str, Any]] = []
        for u in (stakeholder_users or []):
            if not isinstance(u, dict):
                continue
            nu = ensure_stakeholder_user_ids(u, existing_stk_ids)
            normalized_users.append(nu)
            sid = nu["stakeholderId"]
            reg["stakeholders"][sid] = {
                "stakeholderId": sid,
                "nizamId": nu.get("nizamId") or sid,
                "role": nu["role"],
                "label": ROLE_LABELS.get(nu["role"], nu["role"].title()),
                "businessName": str(nu.get("businessName") or nu.get("label") or "").strip(),
                "email": str(nu.get("email") or "").strip().lower(),
                "mobile": str(nu.get("mobile") or "").strip(),
                "agencyId": nu.get("agencyId") or "",
                "agencyName": nu.get("agencyName") or (reg["agencies"].get(nu.get("agencyId") or "", {}).get("name") or ""),
                "agencyStakeholderId": nu.get("agencyStakeholderId") or (reg["agencies"].get(nu.get("agencyId") or "", {}).get("agencyStakeholderId") or ""),
                "campaignIds": [],
                "createdAt": nu.get("createdAt") or utc_now_iso(),
            }

        # Resolve campaign links & QR bindings
        for c in (campaigns or []):
            if not isinstance(c, dict):
                continue
            cid = normalize_id(c.get("id") or c.get("campaignId") or "")
            if not cid:
                continue
            links = resolve_campaign_identity_links(
                c,
                agencies=combined_agencies,
                stakeholder_users=normalized_users,
                qr_logs=qr_logs,
                existing_registry=existing_registry,
            )
            prev_reg_camp = ((existing_registry or {}).get("campaigns") or {}).get(cid) if isinstance(existing_registry, dict) else None
            reg["campaigns"][cid] = {
                **links,
                "name": str(c.get("name") or cid).strip(),
                "brand": str(c.get("brand") or "").strip(),
                "status": str(c.get("status") or "").strip(),
                "updatedAt": str(c.get("updatedAt") or (prev_reg_camp or {}).get("updatedAt") or ""),
            }
            qr_b = links["qrBinding"]
            reg["qrBindings"][qr_b["qrId"]] = qr_b
            reg["qrBindings"][cid] = qr_b
            for role_info in links["stakeholderLinks"].values():
                sid = role_info.get("stakeholderId")
                if sid and sid in reg["stakeholders"] and cid not in reg["stakeholders"][sid]["campaignIds"]:
                    reg["stakeholders"][sid]["campaignIds"].append(cid)

        reg["updatedAt"] = utc_now_iso()
        return reg
    _mod = _types.ModuleType("taaraa_identity")
    _mod.__file__ = __file__
    for _k, _v in locals().items():
        if _k not in ("_types", "_mod", "_k", "_v"):
            setattr(_mod, _k, _v)
    sys.modules["taaraa_identity"] = _mod
    return _mod

_tid = _build_embedded_taaraa_identity()
try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(BASE_DIR, ".env"))
except ImportError:
    pass
_tid.load_unified_env(os.path.join(BASE_DIR, ".env"), default_port=5000)

# Integrated environment defaults (OS env vars and Vercel Project Settings take precedence)
_DEFAULT_ENV_CONFIG: dict[str, str] = {
    "PORT": "5000",
    "MAIN_APP_URL": "http://127.0.0.1:5000",
    "BOARD_SITE_URL": "http://127.0.0.1:5001",
    "STAKEHOLDERS_APP_URL": "http://127.0.0.1:5002",
    "PROOF_RUNNER_URL": "http://127.0.0.1:5003",
    "SUPABASE_URL": "https://merscfrtbbufafegohcl.supabase.co",
    "SUPABASE_PUBLISHABLE_KEY": "sb_publishable_adieypxkANto0yfIfH1rkA_hYSmmhLe",
    "SUPABASE_JWKS_URL": "https://merscfrtbbufafegohcl.supabase.co/auth/v1/.well-known/jwks.json",
    "SUPABASE_BUCKET": "TaaraOS",
    "SUPABASE_PUBLIC_BASE": "https://merscfrtbbufafegohcl.supabase.co/storage/v1/object/public/TaaraOS",
    "SUPABASE_STORAGE_MODE": "auto",
    "SUPABASE_DB_TABLE": "app_documents",
    "SUPABASE_MIRROR_TO_BUCKET": "1",
    "SUPABASE_CACHE_TTL": "2",
    "IMAGE_SENDER_WEBHOOK_URL": "http://127.0.0.1:5001/api/image-requests/webhook",
}
for _env_k, _env_v in _DEFAULT_ENV_CONFIG.items():
    if not os.environ.get(_env_k):
        os.environ[_env_k] = _env_v
from flask import Flask, Response, jsonify, redirect, render_template, request, send_from_directory, session, url_for
from flask.json.provider import DefaultJSONProvider
from flask_cors import CORS
from werkzeug.middleware.proxy_fix import ProxyFix


ASSETS_DIR = os.path.join(BASE_DIR, "assets")
STATIC_DIR = os.path.join(BASE_DIR, "static")
TEMPLATES_DIR = os.path.join(BASE_DIR, "templates")
MEDIA_DIR = os.path.join(_SERVERLESS_TMP_ROOT, "uploads") if _IS_SERVERLESS else os.path.join(STATIC_DIR, "uploads")

app = Flask(__name__, template_folder=TEMPLATES_DIR, static_folder=STATIC_DIR)
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1, x_prefix=1)
app.secret_key = (
    os.environ.get("FLASK_SECRET_KEY")
    or os.environ.get("SECRET_KEY")
    or hashlib.sha256(f"taaraa-agency-brand-session-{BASE_DIR}".encode("utf-8")).hexdigest()
)
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = _IS_SERVERLESS
if isinstance(app.json, DefaultJSONProvider):
    app.json.ensure_ascii = False
CORS(cast(Any, app))


@app.after_request
def _no_store_api_responses(resp):
    if request.path.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        resp.headers["Pragma"] = "no-cache"
    return resp

PORT = int(os.environ.get("PORT") or 5000)
BOARD_SITE_URL = (
    os.environ.get("BOARD_SITE_URL") or "http://localhost:5001"
).strip().rstrip("/") or "http://localhost:5001"
PROOF_RUNNER_URL = (
    os.environ.get("PROOF_RUNNER_URL") or "http://127.0.0.1:5003"
).strip().rstrip("/") or "http://127.0.0.1:5003"
STAKEHOLDERS_APP_URL = (
    os.environ.get("STAKEHOLDERS_APP_URL") or "http://127.0.0.1:5002"
).strip().rstrip("/") or "http://127.0.0.1:5002"

# Secret keys MUST come from environment variables (Vercel Project Settings or local .env)
OPENAI_API_KEY = (os.environ.get("OPENAI_API_KEY") or "").strip()

IMAGE_REQUEST_API_KEY = (os.environ.get("IMAGE_REQUEST_API_KEY") or "").strip()
IMAGE_SENDER_WEBHOOK_URL = (
    os.environ.get("IMAGE_SENDER_WEBHOOK_URL") or "http://127.0.0.1:5001/api/image-requests/webhook"
).strip()


# ===========================================================================
# Unified Supabase Storage & JSON Record Persistence
# (integrated from .env, requirements.txt, supabase_store.py, supabase_db.py, and migrate_to_supabase_db.py)
# ===========================================================================

SUPABASE_URL = (
    os.environ.get("SUPABASE_URL") or "https://merscfrtbbufafegohcl.supabase.co"
).strip().rstrip("/")
SUPABASE_PUBLISHABLE_KEY = (
    os.environ.get("SUPABASE_PUBLISHABLE_KEY")
    or "sb_publishable_adieypxkANto0yfIfH1rkA_hYSmmhLe"
).strip()
SUPABASE_SECRET_KEY = (
    os.environ.get("SUPABASE_SECRET_KEY")
    or os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    or ""
).strip()
SUPABASE_JWKS_URL = (
    os.environ.get("SUPABASE_JWKS_URL")
    or f"{SUPABASE_URL}/auth/v1/.well-known/jwks.json"
).strip()
SUPABASE_BUCKET = (os.environ.get("SUPABASE_BUCKET") or "TaaraOS").strip() or "TaaraOS"
SUPABASE_PUBLIC_BASE = (
    os.environ.get("SUPABASE_PUBLIC_BASE")
    or f"{SUPABASE_URL}/storage/v1/object/public/{SUPABASE_BUCKET}"
).strip().rstrip("/")
SUPABASE_DB_TABLE = (os.environ.get("SUPABASE_DB_TABLE") or "app_documents").strip() or "app_documents"
SUPABASE_STORAGE_MODE = (os.environ.get("SUPABASE_STORAGE_MODE") or "auto").strip().lower()
SUPABASE_MIRROR_TO_BUCKET = (os.environ.get("SUPABASE_MIRROR_TO_BUCKET") or "1").strip().lower() in ("1", "true", "yes")
SUPABASE_CACHE_TTL = float(os.environ.get("SUPABASE_CACHE_TTL") or 2.0)

_SYNC_COND = threading.Condition()
_SYNC_VERSION = 1
_SYNC_REASON = "init"


def _bump_sync_version(reason: str = "update") -> int:
    global _SYNC_VERSION, _SYNC_REASON
    with _SYNC_COND:
        _SYNC_VERSION += 1
        _SYNC_REASON = reason or "update"
        _SYNC_COND.notify_all()
        return _SYNC_VERSION

LOCAL_DATA_DIR = os.path.join(_SERVERLESS_TMP_ROOT, "data") if _IS_SERVERLESS else os.path.join(BASE_DIR, "data")
LOCAL_DOC_DIR = os.path.join(LOCAL_DATA_DIR, "local_documents")
LOCAL_PENDING_SYNC_FILE = os.path.join(LOCAL_DATA_DIR, "pending_sync.json")
_CLOUD_AUTH_COOLDOWN = 60.0
_CLOUD_AUTH_LOCK = threading.RLock()
_CLOUD_AUTH_STATE: dict[str, Any] = {"failed_at": 0.0, "error": None}

if not SUPABASE_URL or not SUPABASE_SECRET_KEY:
    logging.getLogger("taaraa.supabase").warning(
        "SUPABASE_SECRET_KEY is not set in environment; set it in Vercel Project Settings -> Environment Variables or local .env for read/write DB access."
    )

SUPABASE_REST_BASE = f"{SUPABASE_URL}/rest/v1/{SUPABASE_DB_TABLE}"
SUPABASE_STORAGE_OBJECT_BASE = f"{SUPABASE_URL}/storage/v1/object/{quote(SUPABASE_BUCKET, safe='')}"

# Compatibility aliases (from supabase_db.py)
DB_TABLE = SUPABASE_DB_TABLE
STORAGE_MODE = SUPABASE_STORAGE_MODE
MIRROR_TO_BUCKET = SUPABASE_MIRROR_TO_BUCKET
REST_BASE = SUPABASE_REST_BASE
STORAGE_OBJECT_BASE = SUPABASE_STORAGE_OBJECT_BASE

_SB_LOG = logging.getLogger("taaraa.supabase")
_DB_RETRY_STATUS = {408, 425, 429, 500, 502, 503, 504}
_DB_MAX_ATTEMPTS = 3
_DB_TABLE_RECHECK_SECONDS = 60.0
MIGRATION_ROOTS = ("records", "json_db")


class SupabaseError(RuntimeError):
    pass


class _TableMissing(Exception):
    pass

VALID_ROLES = ("printer", "fabricator", "logistics", "installer", "proof-runner")
BOARD_PROCESS_SEQUENCE = (
    {"step": 1, "role": "fabricator", "label": "Fabricator", "processLabel": "Process 1"},
    {"step": 2, "role": "printer", "label": "Printer", "processLabel": "Process 2"},
    {"step": 3, "role": "logistics", "label": "Logistics", "processLabel": "Process 3"},
    {"step": 4, "role": "installer", "label": "Installer", "processLabel": "Process 4"},
    {"step": 5, "role": "proof-runner", "label": "Proof Runner", "processLabel": "Process 5"},
)
_STATUS_WEIGHT = {
    "completed": 3,
    "dispatched": 2,
    "uploaded": 2,
    "pending": 1,
    "locked": 0,
}

_SESSION = requests.Session()
_TLS = threading.local()


def _get_session() -> requests.Session:
    s = getattr(_TLS, "session", None)
    if s is None:
        s = requests.Session()
        adapter = HTTPAdapter(pool_connections=8, pool_maxsize=16)
        s.mount("https://", adapter)
        s.mount("http://", adapter)
        _TLS.session = s
    return s


_LOCK = threading.RLock()
_IO_POOL = ThreadPoolExecutor(max_workers=16)
_CACHE_LOCK = threading.RLock()
_IMG_LIST_CACHE: dict[str, Any] = {"ts": 0.0, "data": None}
_IMG_TTL = 120.0


def _is_cloud_auth_error(status_code: int, text: str = "") -> bool:
    if status_code < 400:
        return False
    if status_code in (401, 403):
        return True
    msg = text or ""
    return any(tok in msg for tok in ("Invalid Compact JWS", "Unregistered API key", "AccessDenied", "Unauthorized"))


def _mark_cloud_auth_failed(err: str) -> None:
    with _CLOUD_AUTH_LOCK:
        _CLOUD_AUTH_STATE["failed_at"] = time.time()
        _CLOUD_AUTH_STATE["error"] = (err or "Unauthorized")[:300]


def _clear_cloud_auth_failed() -> None:
    with _CLOUD_AUTH_LOCK:
        _CLOUD_AUTH_STATE["failed_at"] = 0.0
        _CLOUD_AUTH_STATE["error"] = None


def _cloud_auth_in_cooldown() -> bool:
    with _CLOUD_AUTH_LOCK:
        ts = float(_CLOUD_AUTH_STATE.get("failed_at") or 0.0)
        return ts > 0.0 and (time.time() - ts) < _CLOUD_AUTH_COOLDOWN


def _auth_headers(extra: dict | None = None) -> dict:
    return _tid.supabase_auth_headers(SUPABASE_SECRET_KEY, extra)


def normalize_role(raw_role: str) -> str:
    r = (raw_role or "").strip().lower().replace("_", "-")
    return r if r in VALID_ROLES else ""


def is_supabase_url(url: str | None) -> bool:
    return bool(
        url
        and isinstance(url, str)
        and (
            f"{SUPABASE_URL}/storage/v1/object/public/" in url
            or ".supabase.co/storage/v1/object/public/" in url
        )
    )


def get_masked_summary() -> str:
    host = SUPABASE_URL.replace("https://", "").replace("http://", "")
    return f"supabase://{host}/storage/{SUPABASE_BUCKET}"


def check_bucket_health() -> tuple[bool, dict, int, str | None]:
    start = time.time()
    try:
        resp = _get_session().get(
            f"{SUPABASE_URL}/storage/v1/bucket/{quote(SUPABASE_BUCKET, safe='')}",
            headers=_auth_headers(),
            timeout=12,
        )
        latency_ms = int((time.time() - start) * 1000)
        if resp.ok:
            return True, resp.json(), latency_ms, None
        return False, {}, latency_ms, f"Supabase Storage HTTP {resp.status_code}: {resp.text[:200]}"
    except Exception as err:
        latency_ms = int((time.time() - start) * 1000)
        return False, {}, latency_ms, str(err)


# ---------------------------------------------------------------------------
# Integrated Supabase Postgres (PostgREST) & Bucket JSON Document Persistence
# + Bucket-to-Postgres Migration (integrated from supabase_db.py & migrate_to_supabase_db.py)
# ---------------------------------------------------------------------------

def _sb_request(method: str, url: str, *, timeout: float = 15, **kwargs) -> requests.Response:
    """HTTP request with retries on transient failures (network, 429, 5xx)."""
    last_exc: Exception | None = None
    for attempt in range(_DB_MAX_ATTEMPTS):
        try:
            resp = _get_session().request(method, url, timeout=timeout, **kwargs)
            if resp.status_code not in _DB_RETRY_STATUS or attempt == _DB_MAX_ATTEMPTS - 1:
                return resp
            retry_after = resp.headers.get("Retry-After")
            delay = float(retry_after) if retry_after and retry_after.isdigit() else 0.4 * (2 ** attempt)
        except (requests.ConnectionError, requests.Timeout) as exc:
            last_exc = exc
            if attempt == _DB_MAX_ATTEMPTS - 1:
                break
            delay = 0.4 * (2 ** attempt)
        time.sleep(min(delay, 5.0))
    raise SupabaseError(f"Supabase {method} {url} failed after {_DB_MAX_ATTEMPTS} attempts: {last_exc}")


def _clean_doc_path(path: str) -> str:
    return (path or "").strip().lstrip("/")


def _pg_quote(value: str) -> str:
    """Quote a value for a PostgREST filter (handles '.', ',', '(' etc.)."""
    return '"' + value.replace("\\", "\\\\").replace('"', '\\"') + '"'


_DB_STATE_LOCK = threading.RLock()
_DB_PROBE_LOCK = threading.Lock()
_DB_TABLE_STATE: dict[str, Any] = {"available": None, "checked_at": 0.0, "error": None}


def _is_missing_table(resp: requests.Response) -> bool:
    if resp.status_code not in (404, 400):
        return False
    text = resp.text or ""
    return "PGRST205" in text or "42P01" in text or "does not exist" in text or "schema cache" in text


def db_enabled(force_check: bool = False) -> bool:
    if SUPABASE_STORAGE_MODE == "bucket":
        return False
    if SUPABASE_STORAGE_MODE == "database":
        return True
    now = time.time()
    with _DB_STATE_LOCK:
        known = _DB_TABLE_STATE["available"]
        if known is True and not force_check:
            return True
        if known is False and not force_check and now - float(_DB_TABLE_STATE["checked_at"] or 0.0) < _DB_TABLE_RECHECK_SECONDS:
            return False
    with _DB_PROBE_LOCK:
        now = time.time()
        with _DB_STATE_LOCK:
            known = _DB_TABLE_STATE["available"]
            if known is True and not force_check:
                return True
            if known is False and not force_check and now - float(_DB_TABLE_STATE["checked_at"] or 0.0) < _DB_TABLE_RECHECK_SECONDS:
                return False
        try:
            resp = _sb_request("GET", SUPABASE_REST_BASE, params={"select": "path", "limit": "1"}, headers=_auth_headers(), timeout=5)
            available = resp.ok
            if resp.ok:
                err = None
                _clear_cloud_auth_failed()
            elif resp.status_code in (401, 403):
                err = (
                    f"SUPABASE_SECRET_KEY was rejected (HTTP {resp.status_code}: {resp.text[:120]}). "
                    "Copy a valid secret key from Supabase Dashboard > Project Settings > API Keys into .env."
                )
                _mark_cloud_auth_failed(err)
            elif _is_missing_table(resp):
                err = f"Table '{SUPABASE_DB_TABLE}' does not exist yet: run supabase/schema.sql in the Supabase SQL editor."
            else:
                err = f"HTTP {resp.status_code}: {resp.text[:200]}"
        except SupabaseError:
            with _DB_STATE_LOCK:
                return bool(_DB_TABLE_STATE["available"])
        with _DB_STATE_LOCK:
            if available and _DB_TABLE_STATE["available"] is not True:
                _SB_LOG.info("Supabase table '%s' detected: JSON documents now stored in Postgres.", SUPABASE_DB_TABLE)
            if not available and _DB_TABLE_STATE["available"] is not False:
                _SB_LOG.warning("Supabase database unavailable, using Storage bucket for JSON. Reason: %s", err)
            _DB_TABLE_STATE.update(available=available, checked_at=now, error=err)
        return available


_DOC_CACHE_LOCK = threading.RLock()
_DOC_CACHE: dict[str, tuple[float, object]] = {}
_DOC_LEGACY_CHECKED: set[str] = set()
_DOC_MISSING = object()
_LOCAL_STORE_LOCK = threading.RLock()


def _local_doc_file(path: str) -> str:
    clean = _clean_doc_path(path).replace("\\", "/")
    base_abs = os.path.abspath(LOCAL_DOC_DIR)
    target = os.path.abspath(os.path.normpath(os.path.join(base_abs, *([p for p in clean.split("/") if p] or ["_root.json"]))))
    if os.path.commonpath([base_abs, target]) != base_abs:
        raise ValueError(f"Invalid local document path: {path}")
    return target


def _load_pending_sync_manifest() -> set[str]:
    if not os.path.exists(LOCAL_PENDING_SYNC_FILE):
        return set()
    try:
        with open(LOCAL_PENDING_SYNC_FILE, "r", encoding="utf-8") as fh:
            raw = json.load(fh)
        if isinstance(raw, list):
            return {_clean_doc_path(p) for p in raw if isinstance(p, str) and p.strip()}
    except Exception:
        pass
    return set()


_LOCAL_PENDING_SYNC: set[str] = _load_pending_sync_manifest()
_LOCAL_PENDING_MTIME: dict[str, float] = {"mtime": -1.0}
try:
    if os.path.isfile(LOCAL_PENDING_SYNC_FILE):
        _LOCAL_PENDING_MTIME["mtime"] = os.path.getmtime(LOCAL_PENDING_SYNC_FILE)
except Exception:
    pass


def _refresh_pending_sync_manifest() -> set[str]:
    """Reload pending_sync.json when updated by Proof Runner sharing the local store."""
    with _LOCAL_STORE_LOCK:
        try:
            if not os.path.isfile(LOCAL_PENDING_SYNC_FILE):
                if _LOCAL_PENDING_MTIME["mtime"] != -1.0:
                    _LOCAL_PENDING_SYNC.clear()
                    _LOCAL_PENDING_MTIME["mtime"] = -1.0
                return set(_LOCAL_PENDING_SYNC)
            cur_mtime = os.path.getmtime(LOCAL_PENDING_SYNC_FILE)
            if cur_mtime != _LOCAL_PENDING_MTIME["mtime"]:
                with open(LOCAL_PENDING_SYNC_FILE, "r", encoding="utf-8") as fh:
                    raw = json.load(fh)
                if isinstance(raw, list):
                    _LOCAL_PENDING_SYNC.clear()
                    _LOCAL_PENDING_SYNC.update(_clean_doc_path(p) for p in raw if isinstance(p, str) and p.strip())
                _LOCAL_PENDING_MTIME["mtime"] = cur_mtime
        except Exception:
            pass
        return set(_LOCAL_PENDING_SYNC)


def _save_pending_sync_manifest() -> None:
    try:
        os.makedirs(LOCAL_DATA_DIR, exist_ok=True)
        tmp_path = f"{LOCAL_PENDING_SYNC_FILE}.tmp.{threading.get_ident()}"
        with open(tmp_path, "w", encoding="utf-8") as fh:
            json.dump(sorted(_LOCAL_PENDING_SYNC), fh, indent=2, ensure_ascii=False)
        os.replace(tmp_path, LOCAL_PENDING_SYNC_FILE)
        _LOCAL_PENDING_MTIME["mtime"] = os.path.getmtime(LOCAL_PENDING_SYNC_FILE)
    except OSError:
        pass


def _local_read_doc(path: str):
    try:
        fpath = _local_doc_file(path)
    except ValueError:
        return _DOC_MISSING
    if not os.path.isfile(fpath):
        return _DOC_MISSING
    try:
        with _LOCAL_STORE_LOCK:
            with open(fpath, "r", encoding="utf-8") as fh:
                return json.load(fh)
    except Exception:
        return _DOC_MISSING


def _local_write_doc(path: str, payload) -> None:
    try:
        fpath = _local_doc_file(path)
        os.makedirs(os.path.dirname(fpath), exist_ok=True)
        tmp_path = f"{fpath}.tmp.{threading.get_ident()}"
        with _LOCAL_STORE_LOCK:
            with open(tmp_path, "w", encoding="utf-8") as fh:
                json.dump(payload, fh, ensure_ascii=False)
            os.replace(tmp_path, fpath)
    except OSError:
        pass


def _local_delete_doc(path: str) -> None:
    try:
        fpath = _local_doc_file(path)
    except ValueError:
        return
    with _LOCAL_STORE_LOCK:
        try:
            if os.path.isfile(fpath):
                os.remove(fpath)
        except OSError:
            pass


def _doc_cache_get(path: str):
    with _DOC_CACHE_LOCK:
        hit = _DOC_CACHE.get(path)
        if hit and time.time() - hit[0] < SUPABASE_CACHE_TTL:
            return True, copy.deepcopy(hit[1])
    return False, None


def _doc_cache_put(path: str, value) -> None:
    with _DOC_CACHE_LOCK:
        _DOC_CACHE[path] = (time.time(), copy.deepcopy(value))


def invalidate_doc_cache(paths: list[str] | None = None) -> None:
    with _DOC_CACHE_LOCK:
        if paths is None:
            _DOC_CACHE.clear()
            return
        for p in paths:
            _DOC_CACHE.pop(_clean_doc_path(p), None)


def _bucket_read_json(path: str):
    if _cloud_auth_in_cooldown():
        pub_resp = _sb_request(
            "GET", f"{SUPABASE_PUBLIC_BASE}/{quote(path, safe='/')}",
            headers={"Cache-Control": "no-cache"}, timeout=6,
        )
        if pub_resp.ok:
            return pub_resp.json() if pub_resp.content else _DOC_MISSING
        if pub_resp.status_code == 404 or (
            pub_resp.status_code == 400 and ("not_found" in pub_resp.text or "Object not found" in pub_resp.text)
        ):
            return _DOC_MISSING
        raise SupabaseError(f"Public Storage read {path} HTTP {pub_resp.status_code}: {pub_resp.text[:200]}")

    resp = _sb_request(
        "GET", f"{SUPABASE_STORAGE_OBJECT_BASE}/{quote(path, safe='/')}",
        headers=_auth_headers({"Cache-Control": "no-cache"}), timeout=6,
    )
    if not resp.ok and _is_cloud_auth_error(resp.status_code, resp.text):
        _mark_cloud_auth_failed(f"Storage read {path} HTTP {resp.status_code}: {resp.text[:200]}")
        pub_resp = _sb_request(
            "GET", f"{SUPABASE_PUBLIC_BASE}/{quote(path, safe='/')}",
            headers={"Cache-Control": "no-cache"}, timeout=6,
        )
        if pub_resp.ok:
            return pub_resp.json() if pub_resp.content else _DOC_MISSING
        if pub_resp.status_code == 404 or (
            pub_resp.status_code == 400 and ("not_found" in pub_resp.text or "Object not found" in pub_resp.text)
        ):
            return _DOC_MISSING
    if resp.status_code == 404 or (
        resp.status_code == 400 and ("not_found" in resp.text or "Object not found" in resp.text)
    ):
        return _DOC_MISSING
    if not resp.ok:
        raise SupabaseError(f"Storage read {path} HTTP {resp.status_code}: {resp.text[:200]}")
    return resp.json() if resp.content else _DOC_MISSING


def _bucket_write_json(path: str, payload) -> None:
    resp = _sb_request(
        "POST", f"{SUPABASE_STORAGE_OBJECT_BASE}/{quote(path, safe='/')}",
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers=_auth_headers({"Content-Type": "application/json", "Cache-Control": "no-cache", "x-upsert": "true"}),
        timeout=20,
    )
    if not resp.ok:
        err_msg = f"Storage write {path} HTTP {resp.status_code}: {resp.text[:200]}"
        if not resp.ok and _is_cloud_auth_error(resp.status_code, resp.text):
            _mark_cloud_auth_failed(err_msg)
        raise SupabaseError(err_msg)
    _clear_cloud_auth_failed()


def _db_read_doc(path: str):
    resp = _sb_request(
        "GET", SUPABASE_REST_BASE,
        params={"select": "data", "path": f"eq.{path}", "limit": "1"},
        headers=_auth_headers({"Accept": "application/json"}), timeout=15,
    )
    if _is_missing_table(resp):
        with _DB_STATE_LOCK:
            _DB_TABLE_STATE.update(available=False, checked_at=time.time(), error=resp.text[:200])
        raise _TableMissing()
    if not resp.ok:
        raise SupabaseError(f"DB read {path} HTTP {resp.status_code}: {resp.text[:200]}")
    rows = resp.json() or []
    return rows[0].get("data") if rows else _DOC_MISSING


def _db_upsert_docs(rows: list[dict], *, ignore_duplicates: bool = False) -> None:
    if not rows:
        return
    resolution = "ignore-duplicates" if ignore_duplicates else "merge-duplicates"
    resp = _sb_request(
        "POST", SUPABASE_REST_BASE,
        params={"on_conflict": "path"},
        data=json.dumps(rows, ensure_ascii=False).encode("utf-8"),
        headers=_auth_headers({
            "Content-Type": "application/json",
            "Prefer": f"resolution={resolution},return=minimal",
        }),
        timeout=25,
    )
    if _is_missing_table(resp):
        with _DB_STATE_LOCK:
            _DB_TABLE_STATE.update(available=False, checked_at=time.time(), error=resp.text[:200])
        raise _TableMissing()
    if not resp.ok:
        names = ", ".join(r["path"] for r in rows[:5])
        raise SupabaseError(f"DB upsert [{names}] HTTP {resp.status_code}: {resp.text[:200]}")


def _db_delete_docs(paths: list[str]) -> None:
    if not paths:
        return
    in_list = ",".join(_pg_quote(p) for p in paths)
    resp = _sb_request("DELETE", SUPABASE_REST_BASE, params={"path": f"in.({in_list})"}, headers=_auth_headers(), timeout=15)
    if not resp.ok and not _is_missing_table(resp):
        raise SupabaseError(f"DB delete HTTP {resp.status_code}: {resp.text[:200]}")


def read_document(path: str, default=None, force_refresh: bool = False):
    """Return the JSON document stored at ``path`` (or a copy of ``default``)."""
    path = _clean_doc_path(path)
    pending_set = _refresh_pending_sync_manifest()
    if path in pending_set:
        local_val = _local_read_doc(path)
        if local_val is not _DOC_MISSING:
            _doc_cache_put(path, local_val)
            return copy.deepcopy(local_val)

    if not force_refresh:
        hit, value = _doc_cache_get(path)
        if hit:
            return value

    value = _DOC_MISSING
    if True:
        if db_enabled():
            try:
                value = _db_read_doc(path)
                if value is _DOC_MISSING and path not in _DOC_LEGACY_CHECKED:
                    legacy = _bucket_read_json(path)
                    _DOC_LEGACY_CHECKED.add(path)
                    if legacy is not _DOC_MISSING:
                        _db_upsert_docs([{"path": path, "data": legacy}], ignore_duplicates=True)
                        _SB_LOG.info("Migrated %s from Storage bucket into table %s", path, SUPABASE_DB_TABLE)
                        value = _db_read_doc(path)
                        if value is _DOC_MISSING:
                            value = legacy
            except (_TableMissing, SupabaseError):
                try:
                    value = _bucket_read_json(path)
                except SupabaseError:
                    value = _local_read_doc(path)
        else:
            try:
                value = _bucket_read_json(path)
            except SupabaseError:
                value = _local_read_doc(path)

    if value is _DOC_MISSING:
        value = _local_read_doc(path)

    result = copy.deepcopy(default) if value is _DOC_MISSING else value
    _doc_cache_put(path, result)
    return copy.deepcopy(result)


def _notify_peer_modules(paths: list[str] | None = None) -> None:
    """Cache invalidation broadcast to Board (5001), Stakeholders (5002), and Proof Runner (5003/5053)."""
    clean_paths = [str(p).lstrip("/") for p in (paths or []) if p]
    raw_targets = [BOARD_SITE_URL, STAKEHOLDERS_APP_URL, PROOF_RUNNER_URL]
    if not _IS_SERVERLESS:
        raw_targets.extend([
            "http://127.0.0.1:5001",
            "http://127.0.0.1:5002",
            "http://127.0.0.1:5003",
            "http://127.0.0.1:5053",
            "http://127.0.0.1:8003",
            "http://127.0.0.1:8083",
        ])
    targets: list[str] = []
    seen_targets: set[str] = set()
    for raw in raw_targets:
        base = (raw or "").strip().rstrip("/")
        if not base or base in seen_targets:
            continue
        host = (urlparse(base).hostname or "").lower()
        if _IS_SERVERLESS and host in ("127.0.0.1", "localhost", "::1"):
            continue
        seen_targets.add(base)
        targets.append(base)
    if not targets:
        return

    def _worker() -> None:
        payload = {"paths": clean_paths, "source": "main"}
        for base in targets:
            try:
                requests.post(f"{base}/api/db/invalidate", json=payload, timeout=1.5)
            except Exception:
                pass

    threading.Thread(target=_worker, daemon=True).start()


def write_documents(items: list[tuple[str, object]]) -> None:
    """Atomically upsert several documents with durable local fallback when cloud auth/DB is unavailable."""
    rows: dict[str, object] = {}
    for path, payload in items or []:
        rows[_clean_doc_path(path)] = payload
    if not rows:
        return

    wrote_db = False
    wrote_bucket = False
    if db_enabled():
        try:
            _db_upsert_docs([{"path": p, "data": d} for p, d in rows.items()])
            wrote_db = True
        except (_TableMissing, SupabaseError):
            wrote_db = False

    if (not wrote_db or SUPABASE_MIRROR_TO_BUCKET) and not _cloud_auth_in_cooldown():
        bucket_ok = True
        for p, d in rows.items():
            try:
                _bucket_write_json(p, d)
            except SupabaseError as err:
                bucket_ok = False
                if _is_cloud_auth_error(403, str(err)):
                    _mark_cloud_auth_failed(str(err))
                    break
                if wrote_db:
                    _SB_LOG.warning("Bucket mirror write failed for %s: %s", p, err)
                else:
                    break
        if bucket_ok:
            wrote_bucket = True
            _clear_cloud_auth_failed()

    if not wrote_db and not wrote_bucket:
        with _LOCAL_STORE_LOCK:
            for p, d in rows.items():
                _local_write_doc(p, d)
                _LOCAL_PENDING_SYNC.add(p)
            _save_pending_sync_manifest()
        _SB_LOG.warning(
            "Saved %d document(s) to local fallback store pending cloud sync (%s).",
            len(rows),
            _CLOUD_AUTH_STATE.get("error") or "Supabase unavailable",
        )
    else:
        with _LOCAL_STORE_LOCK:
            changed = False
            for p in rows:
                _local_delete_doc(p)
                if p in _LOCAL_PENDING_SYNC:
                    _LOCAL_PENDING_SYNC.discard(p)
                    changed = True
            if changed:
                _save_pending_sync_manifest()

    with _DOC_CACHE_LOCK:
        for p, d in rows.items():
            _DOC_LEGACY_CHECKED.add(p)
            _DOC_CACHE[p] = (time.time(), copy.deepcopy(d))
    _notify_peer_modules(list(rows.keys()))


def write_document(path: str, payload) -> dict:
    write_documents([(path, payload)])
    clean_p = _clean_doc_path(path)
    with _LOCAL_STORE_LOCK:
        pending = clean_p in _LOCAL_PENDING_SYNC
    prefix = "local" if pending else (SUPABASE_DB_TABLE if db_enabled() else SUPABASE_BUCKET)
    return {"Key": f"{prefix}/{clean_p}", "localFallback": pending}


def delete_documents(paths: list[str]) -> None:
    clean = [_clean_doc_path(p) for p in paths or [] if p]
    if not clean:
        return
    if db_enabled():
        try:
            _db_delete_docs(clean)
        except SupabaseError:
            pass
    with _LOCAL_STORE_LOCK:
        changed = False
        for p in clean:
            _local_delete_doc(p)
            if p in _LOCAL_PENDING_SYNC:
                _LOCAL_PENDING_SYNC.discard(p)
                changed = True
        if changed:
            _save_pending_sync_manifest()
    invalidate_doc_cache(clean)


def sync_pending_local_documents() -> dict:
    """Push any locally queued JSON documents to Supabase Postgres / Storage once auth is restored."""
    _clear_cloud_auth_failed()
    db_ok = db_enabled(force_check=True)
    with _LOCAL_STORE_LOCK:
        pending_paths = sorted(_LOCAL_PENDING_SYNC)
    if not pending_paths:
        return {
            "success": True,
            "synced": 0,
            "remaining": 0,
            "databaseConnected": db_ok,
            "errors": [],
        }

    items: list[tuple[str, object]] = []
    for p in pending_paths:
        doc = _local_read_doc(p)
        if doc is not _DOC_MISSING:
            items.append((p, doc))

    if not items:
        with _LOCAL_STORE_LOCK:
            _LOCAL_PENDING_SYNC.clear()
            _save_pending_sync_manifest()
        return {"success": True, "synced": 0, "remaining": 0, "databaseConnected": db_ok, "errors": []}

    wrote_db = False
    wrote_bucket = False
    errors: list[str] = []
    if db_ok:
        try:
            _db_upsert_docs([{"path": p, "data": d} for p, d in items])
            wrote_db = True
        except Exception as exc:
            errors.append(str(exc))

    if not wrote_db or SUPABASE_MIRROR_TO_BUCKET:
        bucket_ok = True
        for p, d in items:
            try:
                _bucket_write_json(p, d)
            except Exception as exc:
                bucket_ok = False
                errors.append(str(exc))
                break
        if bucket_ok:
            wrote_bucket = True

    if wrote_db or wrote_bucket:
        with _LOCAL_STORE_LOCK:
            for p, _ in items:
                _local_delete_doc(p)
                _LOCAL_PENDING_SYNC.discard(p)
            _save_pending_sync_manifest()
        return {
            "success": True,
            "synced": len(items),
            "remaining": len(_LOCAL_PENDING_SYNC),
            "databaseConnected": db_ok,
            "errors": errors,
        }

    return {
        "success": False,
        "synced": 0,
        "remaining": len(pending_paths),
        "databaseConnected": db_ok,
        "errors": errors,
    }


def db_health() -> dict:
    """Connectivity report for the status endpoints."""
    start = time.time()
    db_ok = db_enabled(force_check=True)
    latency_ms = int((time.time() - start) * 1000)
    with _DB_STATE_LOCK:
        err = _DB_TABLE_STATE["error"]
    with _LOCAL_STORE_LOCK:
        pending_count = len(_LOCAL_PENDING_SYNC)
    with _CLOUD_AUTH_LOCK:
        cloud_err = _CLOUD_AUTH_STATE.get("error")
    return {
        "databaseConnected": db_ok,
        "databaseTable": SUPABASE_DB_TABLE,
        "databaseLatencyMs": latency_ms,
        "databaseError": None if db_ok else err,
        "supabaseUrl": SUPABASE_URL,
        "storageMode": "database" if db_ok else "bucket",
        "mirrorToBucket": SUPABASE_MIRROR_TO_BUCKET,
        "localFallbackActive": bool(pending_count or cloud_err),
        "pendingCloudSyncCount": pending_count,
        "cloudWriteError": cloud_err,
    }


# Compatibility function aliases (from supabase_db.py)
auth_headers = _auth_headers
database_enabled = db_enabled
invalidate = invalidate_doc_cache


def list_bucket_json_keys(prefix: str, depth: int = 0) -> list[str]:
    if depth > 8:
        return []
    keys: list[str] = []
    offset = 0
    while True:
        resp = _sb_request(
            "POST",
            f"{SUPABASE_URL}/storage/v1/object/list/{quote(SUPABASE_BUCKET, safe='')}",
            json={"prefix": prefix, "limit": 1000, "offset": offset},
            headers=_auth_headers({"Content-Type": "application/json"}),
        )
        if not resp.ok:
            raise SupabaseError(f"Listing {prefix!r} failed: HTTP {resp.status_code} {resp.text[:200]}")
        rows = resp.json() or []
        for row in rows:
            name = (row.get("name") or "").strip("/")
            if not name or name == ".emptyFolderPlaceholder":
                continue
            full = f"{prefix}/{name}"
            if row.get("id") is None:
                keys.extend(list_bucket_json_keys(full, depth + 1))
            elif name.lower().endswith(".json"):
                keys.append(full)
        if len(rows) < 1000:
            return keys
        offset += 1000


# Compatibility function alias (from migrate_to_supabase_db.py)
list_json_keys = list_bucket_json_keys


def migrate_bucket_json_to_db(*, dry_run: bool = False, overwrite: bool = False, verbose: bool = False) -> dict:
    """Copy every JSON document in bucket (records/ and json_db/) into Postgres app_documents."""
    if not dry_run and not db_enabled(force_check=True):
        err = db_health().get("databaseError")
        hint = "Run supabase/schema.sql in the Supabase SQL editor first."
        if verbose:
            print(f"Table '{SUPABASE_DB_TABLE}' is not reachable: {err}")
            print(hint)
        return {
            "success": False,
            "dryRun": dry_run,
            "overwrite": overwrite,
            "table": SUPABASE_DB_TABLE,
            "bucket": SUPABASE_BUCKET,
            "found": 0,
            "copied": 0,
            "planned": 0,
            "failed": 0,
            "keys": [],
            "errors": [{"error": err}],
            "error": err,
            "hint": hint,
        }

    try:
        keys = [k for root in MIGRATION_ROOTS for k in list_bucket_json_keys(root)]
    except SupabaseError as exc:
        if verbose:
            print(str(exc))
        return {
            "success": False,
            "dryRun": dry_run,
            "overwrite": overwrite,
            "table": SUPABASE_DB_TABLE,
            "bucket": SUPABASE_BUCKET,
            "found": 0,
            "copied": 0,
            "planned": 0,
            "failed": 0,
            "keys": [],
            "errors": [{"error": str(exc)}],
            "error": str(exc),
        }

    if verbose:
        print(f"Found {len(keys)} JSON documents in bucket '{SUPABASE_BUCKET}'.")

    copied = 0
    failed = 0
    batch: list[dict] = []
    processed_keys: list[str] = []
    errors: list[dict] = []

    def _flush():
        nonlocal copied
        if batch:
            _db_upsert_docs(batch, ignore_duplicates=not overwrite)
            copied += len(batch)
            invalidate_doc_cache([r["path"] for r in batch])
            batch.clear()

    for key in keys:
        try:
            data = _bucket_read_json(key)
        except Exception as exc:
            failed += 1
            errors.append({"key": key, "error": str(exc)})
            if verbose:
                print(f"  ! {key}: {exc}")
            continue
        if data is _DOC_MISSING:
            continue
        processed_keys.append(key)
        if verbose:
            print(f"  {'would copy' if dry_run else 'copy'} {key}")
        if not dry_run:
            batch.append({"path": key, "data": data})
            if len(batch) >= 20:
                try:
                    _flush()
                except Exception as exc:
                    failed += len(batch)
                    errors.append({"keys": [r["path"] for r in batch], "error": str(exc)})
                    batch.clear()
                    if verbose:
                        print(f"  ! batch flush error: {exc}")
    if not dry_run:
        try:
            _flush()
        except Exception as exc:
            failed += len(batch)
            errors.append({"keys": [r["path"] for r in batch], "error": str(exc)})
            batch.clear()
            if verbose:
                print(f"  ! batch flush error: {exc}")

    planned = len(keys) - failed
    if verbose:
        print(f"Done. {'Planned' if dry_run else 'Copied'}: {copied if not dry_run else planned}, failed: {failed}.")

    return {
        "success": failed == 0,
        "dryRun": dry_run,
        "overwrite": overwrite,
        "table": SUPABASE_DB_TABLE,
        "bucket": SUPABASE_BUCKET,
        "found": len(keys),
        "copied": copied if not dry_run else 0,
        "planned": planned if dry_run else copied,
        "failed": failed,
        "keys": processed_keys,
        "errors": errors,
    }


def read_bucket_json(full_path: str, default=None, force_refresh: bool = False):
    """Read a JSON document (Supabase Postgres table, legacy bucket as fallback)."""
    return read_document(full_path, default=default, force_refresh=force_refresh)


def write_bucket_json(full_path: str, payload) -> dict:
    """Upsert a JSON document into Supabase Postgres (bucket while table is absent)."""
    return write_document(full_path, payload)


def _database_label() -> str:
    if db_enabled():
        return f"Supabase Postgres ({SUPABASE_DB_TABLE})"
    return f"Supabase Storage ({SUPABASE_BUCKET})"


def read_json_record(name: str, default=None, force_refresh: bool = False):
    return read_bucket_json(f"records/{name.lstrip('/')}", default=default, force_refresh=force_refresh)


def write_json_record(name: str, payload) -> dict:
    return write_bucket_json(f"records/{name.lstrip('/')}", payload)


def _parallel_read_json(spec: dict, force_refresh: bool = False) -> dict:
    if not spec:
        return {}
    futs = {
        k: _IO_POOL.submit(read_bucket_json, path, default, force_refresh)
        for k, (path, default) in spec.items()
    }
    return {k: fut.result() for k, fut in futs.items()}


def _parallel_write_json(items: list) -> None:
    # One request / one transaction for every document in the batch.
    write_documents(items or [])


def _sanitize_campaign_dict(item: dict) -> dict:
    clean = {k: v for k, v in (item or {}).items() if k not in ("_id", "creativeDataUrl")}
    cu = clean.get("creativeUrl")
    if isinstance(cu, str) and cu.strip().lower().startswith("data:"):
        clean["creativeUrl"] = ""
    return clean


def upload_image_bytes(raw_bytes: bytes, object_key: str, content_type: str = "image/jpeg"):
    clean_key = re.sub(r"[^a-zA-Z0-9/._-]", "_", (object_key or "image.jpg").lstrip("/"))
    if clean_key.startswith("taaraa_os/") or clean_key.startswith("images/"):
        final_key = clean_key
    else:
        final_key = f"taaraa_os/{clean_key}"

    if _cloud_auth_in_cooldown():
        return False, None, final_key, str(_CLOUD_AUTH_STATE.get("error") or "Supabase auth cooldown active")

    url = f"{SUPABASE_URL}/storage/v1/object/{quote(SUPABASE_BUCKET, safe='')}/{quote(final_key, safe='/')}"
    resp = _get_session().post(
        url,
        data=raw_bytes,
        headers=_auth_headers({
            "Content-Type": content_type or "image/jpeg",
            "Cache-Control": "public, max-age=31536000",
            "x-upsert": "true",
        }),
        timeout=30,
    )
    if resp.ok:
        _clear_cloud_auth_failed()
        with _CACHE_LOCK:
            _IMG_LIST_CACHE["ts"] = 0.0
            _IMG_LIST_CACHE["data"] = None
        public_url = f"{SUPABASE_PUBLIC_BASE}/{quote(final_key, safe='/')}"
        return True, public_url, final_key, None
    err_msg = f"Supabase Storage HTTP {resp.status_code}: {resp.text[:200]}"
    if not resp.ok and _is_cloud_auth_error(resp.status_code, resp.text):
        _mark_cloud_auth_failed(err_msg)
    return False, None, final_key, err_msg


def delete_objects(prefixes: list[str]) -> tuple[bool, str | None]:
    clean = [p.lstrip("/") for p in (prefixes or []) if p]
    if not clean:
        return True, None
    resp = _get_session().delete(
        f"{SUPABASE_URL}/storage/v1/object/{quote(SUPABASE_BUCKET, safe='')}",
        json={"prefixes": clean},
        headers=_auth_headers({"Content-Type": "application/json"}),
        timeout=15,
    )
    db_err = None
    try:
        delete_documents([p for p in clean if p.lower().endswith(".json")])
    except Exception as err:
        db_err = str(err)
    with _CACHE_LOCK:
        _IMG_LIST_CACHE["ts"] = 0.0
        _IMG_LIST_CACHE["data"] = None
    if resp.ok and not db_err:
        return True, None
    if db_err:
        return False, db_err
    return False, f"Supabase DELETE HTTP {resp.status_code}: {resp.text[:200]}"


def _is_real_creative_url(url: str | None) -> bool:
    return bool(url and isinstance(url, str) and url.strip() and not url.strip().lower().startswith("data:image/svg+xml"))


DAILY_SLOT_KEYS = {
    1: "iboxMorning",
    2: "iboxEvening",
    3: "proofRunnerMorning",
    4: "proofRunnerEvening",
}
DAILY_SLOT_NUMS = {v: k for k, v in DAILY_SLOT_KEYS.items()}


def _normalize_daily_slot(slot=None, slot_key: str | None = None) -> tuple[int, str]:
    sk = (slot_key or "").strip()
    if sk in DAILY_SLOT_NUMS:
        return DAILY_SLOT_NUMS[sk], sk
    try:
        sn = int(slot or 1)
    except Exception:
        sn = 1
    if sn not in DAILY_SLOT_KEYS:
        sn = 1
    return sn, DAILY_SLOT_KEYS[sn]


def _extract_image_metadata(key: str):
    clean_key = (key or "").lstrip("/")
    parts = [p for p in clean_key.split("/") if p]
    filename = parts[-1] if parts else ""
    lower_name = filename.lower()
    lower_key = clean_key.lower()
    lower_parts = [p.lower() for p in parts[:-1]]

    slot = ""
    m_slot = re.search(r"(?:^|[_\-/])(?:slot|space)?([1-4])(?:[_\-.]|$)", lower_name)
    if m_slot:
        slot = m_slot.group(1)
    else:
        for s_num in ("1", "2", "3", "4"):
            if f"_slot{s_num}_" in lower_name or f"_space{s_num}_" in lower_name or f"slot{s_num}" in lower_key or f"space{s_num}" in lower_key:
                slot = s_num
                break

    day = ""
    m_day = re.search(r"(?:^|[_\-/])day0?([1-9]\d*)(?:[_\-.]|$)", lower_name)
    if m_day:
        day = str(int(m_day.group(1)))

    role = ""
    campaign_id = ""
    if "daily_audit" in lower_parts or "ibox" in lower_parts or (day and slot in ("1", "2", "3", "4")):
        kind = "daily_audit"
    elif "creative" in lower_parts or "brand_creative" in lower_parts:
        kind = "creative"
    else:
        kind = "stakeholder"

    for idx, seg in enumerate(parts[:-1]):
        norm_r = normalize_role(seg)
        if norm_r:
            role = norm_r
            if idx > 0 and parts[idx - 1].lower() not in {"images", "taaraa_os", "stakeholders", "media", "campaigns"}:
                campaign_id = parts[idx - 1]
            break
    if not role and kind == "stakeholder":
        for known in ("proof-runner", "proof_runner", "fabricator", "printer", "logistics", "installer"):
            if lower_name.startswith(known):
                role = normalize_role(known)
                break
    if not campaign_id:
        for seg in parts[:-1]:
            if seg.upper().startswith("CMP-") or seg.upper().startswith("IND-"):
                campaign_id = seg
                break

    return filename, role, campaign_id, slot, kind, day


def _list_prefix_recursive(prefix: str, depth: int = 0) -> list[dict]:
    if depth > 6:
        return []
    resp = _get_session().post(
        f"{SUPABASE_URL}/storage/v1/object/list/{quote(SUPABASE_BUCKET, safe='')}",
        json={
            "prefix": prefix,
            "limit": 200,
            "offset": 0,
            "sortBy": {"column": "updated_at", "order": "desc"},
        },
        headers=_auth_headers({"Content-Type": "application/json"}),
        timeout=6,
    )
    if not resp.ok:
        return []
    rows = resp.json() if resp.content else []
    if not isinstance(rows, list):
        return []

    collected = []
    for row in rows:
        if not isinstance(row, dict):
            continue
        name = (row.get("name") or "").strip("/")
        if not name or name == ".emptyFolderPlaceholder":
            continue
        full_key = f"{prefix}/{name}" if prefix else name
        if row.get("id") is None:
            if depth == 0 and name in ("records", "json_db"):
                continue
            collected.extend(_list_prefix_recursive(full_key, depth + 1))
        else:
            ts = row.get("updated_at") or row.get("created_at") or ""
            collected.append({"key": full_key, "lastModified": ts})
    return collected


def build_image_index(raw_items: list[dict]) -> dict:
    entries = []
    for item in raw_items or []:
        key_text = (item.get("key") or "").lstrip("/")
        if not key_text or key_text.startswith(("records/", "json_db/")):
            continue
        if key_text.lower().endswith((".json", ".txt")):
            continue
        filename, role, campaign_id, slot, kind, day = _extract_image_metadata(key_text)
        url = f"{SUPABASE_PUBLIC_BASE}/{quote(key_text, safe='/')}"
        entries.append({
            "key": key_text,
            "filename": filename,
            "url": url,
            "role": role,
            "campaignId": campaign_id,
            "slot": slot,
            "kind": kind,
            "day": day,
            "lastModified": item.get("lastModified") or "",
        })

    entries.sort(key=lambda it: it.get("lastModified") or "", reverse=True)
    by_campaign_role: dict = {}
    by_campaign_creative: dict = {}
    by_campaign_daily_audit: dict = {}
    by_role: dict = {}
    by_filename: dict = {}
    for item in entries:
        fn = item["filename"]
        role = item["role"]
        cid = item["campaignId"]
        slot = item["slot"]
        day = item["day"]
        url = item["url"]
        if fn and fn not in by_filename:
            by_filename[fn] = url
        if item.get("kind") == "creative" and cid and cid not in by_campaign_creative:
            by_campaign_creative[cid] = url
        if item.get("kind") == "daily_audit" and cid and day and slot in ("1", "2", "3", "4"):
            d_map = by_campaign_daily_audit.setdefault(cid, {}).setdefault(day, {})
            if slot not in d_map:
                d_map[slot] = url
            sk = DAILY_SLOT_KEYS.get(int(slot))
            if sk and sk not in d_map:
                d_map[sk] = url
        if role and slot in ("1", "2"):
            r_map = by_role.setdefault(role, {})
            if slot not in r_map:
                r_map[slot] = url
            if cid:
                c_map = by_campaign_role.setdefault(cid, {}).setdefault(role, {})
                if slot not in c_map:
                    c_map[slot] = url

    return {
        "count": len(entries),
        "publicUrl": SUPABASE_PUBLIC_BASE,
        "byCampaignRole": by_campaign_role,
        "byCampaignCreative": by_campaign_creative,
        "byCampaignDailyAudit": by_campaign_daily_audit,
        "byRole": by_role,
        "byFilename": by_filename,
        "objects": entries[:500],
    }


def list_image_objects(force_refresh: bool = False) -> dict:
    now = time.time()
    if not force_refresh:
        with _CACHE_LOCK:
            cached = _IMG_LIST_CACHE.get("data")
            if isinstance(cached, dict) and (now - float(_IMG_LIST_CACHE.get("ts") or 0.0)) < _IMG_TTL:
                return cached

    if _cloud_auth_in_cooldown():
        result = {
            "success": False,
            "connected": False,
            "status": 403,
            "bucket": SUPABASE_BUCKET,
            "publicUrl": SUPABASE_PUBLIC_BASE,
            "count": 0,
            "byCampaignRole": {},
            "byCampaignCreative": {},
            "byCampaignDailyAudit": {},
            "byRole": {},
            "byFilename": {},
            "objects": [],
            "error": str(_CLOUD_AUTH_STATE.get("error") or "Supabase auth unavailable"),
        }
        with _CACHE_LOCK:
            _IMG_LIST_CACHE["ts"] = now
            _IMG_LIST_CACHE["data"] = result
        return result

    try:
        raw_items = _list_prefix_recursive("", depth=0)
        parsed = build_image_index(raw_items)
        result = {
            "success": True,
            "connected": True,
            "status": 200,
            "bucket": SUPABASE_BUCKET,
            **parsed,
        }
        with _CACHE_LOCK:
            _IMG_LIST_CACHE["ts"] = now
            _IMG_LIST_CACHE["data"] = result
        return result
    except Exception as err:
        return {
            "success": False,
            "connected": False,
            "status": 500,
            "bucket": SUPABASE_BUCKET,
            "publicUrl": SUPABASE_PUBLIC_BASE,
            "count": 0,
            "byCampaignRole": {},
            "byCampaignCreative": {},
            "byCampaignDailyAudit": {},
            "byRole": {},
            "byFilename": {},
            "objects": [],
            "error": str(err),
        }


def compact_bucket_index(force_refresh: bool = False) -> dict:
    try:
        data = list_image_objects(force_refresh=force_refresh)
        return {
            "connected": bool(data.get("connected")),
            "bucket": data.get("bucket", SUPABASE_BUCKET),
            "publicUrl": data.get("publicUrl", SUPABASE_PUBLIC_BASE),
            "count": int(data.get("count", 0)),
            "byCampaignRole": data.get("byCampaignRole") or {},
            "byCampaignCreative": data.get("byCampaignCreative") or {},
            "byCampaignDailyAudit": data.get("byCampaignDailyAudit") or {},
            "byRole": data.get("byRole") or {},
            "byFilename": data.get("byFilename") or {},
        }
    except Exception:
        return {
            "connected": False,
            "bucket": SUPABASE_BUCKET,
            "publicUrl": SUPABASE_PUBLIC_BASE,
            "count": 0,
            "byCampaignRole": {},
            "byCampaignCreative": {},
            "byCampaignDailyAudit": {},
            "byRole": {},
            "byFilename": {},
        }


# ---------------------------------------------------------------------------
# Sequential Board Workflow Helpers
# ---------------------------------------------------------------------------

def _build_empty_board_steps() -> dict:
    return {
        m["role"]: {
            "step": m["step"],
            "role": m["role"],
            "label": m["label"],
            "processLabel": m["processLabel"],
            "status": "pending",
            "space1Image": None,
            "space2Image": None,
            "signalId": None,
            "uploadedAt": None,
            "completedAt": None,
            "completedBy": None,
        }
        for m in BOARD_PROCESS_SEQUENCE
    }


def _merge_step(s_a: dict | None, s_b: dict | None, a_newer: bool) -> dict:
    sa = s_a if isinstance(s_a, dict) else {}
    sb_step = s_b if isinstance(s_b, dict) else {}
    wa = _STATUS_WEIGHT.get(str(sa.get("status") or "").lower(), 0)
    wb = _STATUS_WEIGHT.get(str(sb_step.get("status") or "").lower(), 0)
    if wa > wb:
        primary, secondary = sa, sb_step
    elif wb > wa:
        primary, secondary = sb_step, sa
    else:
        primary, secondary = (sa, sb_step) if a_newer else (sb_step, sa)

    merged = {**secondary, **primary}
    for field in (
        "space1Image",
        "space2Image",
        "space1IsR2",
        "space2IsR2",
        "space1ObjectKey",
        "space2ObjectKey",
        "space1Provider",
        "space2Provider",
        "space1Note",
        "space2Note",
        "signalId",
        "uploadedAt",
        "completedAt",
        "completedBy",
    ):
        if not merged.get(field) and secondary.get(field):
            merged[field] = secondary.get(field)
    return merged


def merge_board_workflow_maps(map_a: dict | None, map_b: dict | None) -> dict:
    a = map_a if isinstance(map_a, dict) else {}
    b = map_b if isinstance(map_b, dict) else {}
    merged: dict = {}
    for cid in set(a.keys()) | set(b.keys()):
        if not cid:
            continue
        ea = a.get(cid) if isinstance(a.get(cid), dict) else {}
        eb = b.get(cid) if isinstance(b.get(cid), dict) else {}
        if not ea:
            merged[cid] = copy.deepcopy(eb)
            continue
        if not eb:
            merged[cid] = copy.deepcopy(ea)
            continue
        ta = str(ea.get("updatedAt") or ea.get("createdAt") or "")
        tb = str(eb.get("updatedAt") or eb.get("createdAt") or "")
        a_newer = ta >= tb
        base_entry = {**(eb if a_newer else ea), **(ea if a_newer else eb)}
        steps_a = ea.get("steps") if isinstance(ea.get("steps"), dict) else {}
        steps_b = eb.get("steps") if isinstance(eb.get("steps"), dict) else {}
        base_steps = _build_empty_board_steps()
        merged_steps = {}
        for rk in list(base_steps.keys()) + [k for k in (set(steps_a.keys()) | set(steps_b.keys())) if k not in base_steps]:
            merged_steps[rk] = {
                **(base_steps.get(rk) or {}),
                **_merge_step(steps_a.get(rk), steps_b.get(rk), a_newer),
            }
        base_entry["steps"] = merged_steps
        base_entry["campaignId"] = base_entry.get("campaignId") or cid
        base_entry["updatedAt"] = ta if a_newer else tb
        merged[cid] = base_entry
    return merged


def _pick_winning_creative_url(*candidates: str | None) -> str:
    real_urls = [str(u).strip() for u in candidates if _is_real_creative_url(u)]
    for u in real_urls:
        if is_supabase_url(u):
            return u
    return real_urls[0] if real_urls else ""


def ensure_workflow_entries_for_campaigns(
    wf_map: dict | None,
    campaigns: list | None,
    agency: dict | None = None,
    brand_creatives_map: dict | None = None,
    ibox_feeds_map: dict | None = None,
) -> dict:
    merged = copy.deepcopy(wf_map) if isinstance(wf_map, dict) else {}
    ag = agency if isinstance(agency, dict) else {}
    cr_map = brand_creatives_map if isinstance(brand_creatives_map, dict) else {}
    ib_map = ibox_feeds_map if isinstance(ibox_feeds_map, dict) else {}
    now_iso = datetime.now(timezone.utc).isoformat()
    for c in campaigns or []:
        if not isinstance(c, dict) or not c.get("id"):
            continue
        cid = str(c["id"])
        raw_existing = merged.get(cid)
        existing: dict[str, Any] = raw_existing if isinstance(raw_existing, dict) else {}
        raw_cr = cr_map.get(f"id:{cid}")
        cr_entry: dict[str, Any] = raw_cr if isinstance(raw_cr, dict) else {}
        raw_ib = ib_map.get(cid)
        ib_entry: dict[str, Any] = raw_ib if isinstance(raw_ib, dict) else {}
        raw_jc = str(c.get("jobCode") or existing.get("jobCode") or "").strip()
        if not raw_jc:
            raw_jc = f"JOB-{cid}" if not cid.startswith("CMP-") else f"JOB-{cid[4:]}"
        base_steps = _build_empty_board_steps()
        raw_ex_steps = existing.get("steps")
        ex_steps: dict[str, Any] = raw_ex_steps if isinstance(raw_ex_steps, dict) else {}
        steps = {rk: {**base_steps[rk], **(ex_steps.get(rk) or {})} for rk in base_steps}

        creative_url = _pick_winning_creative_url(
            c.get("creativeUrl"),
            cr_entry.get("imageUrl"),
            cr_entry.get("supabaseUrl"),
            existing.get("creativeUrl"),
            existing.get("brandCreativeUrl"),
        )
        creative_name = (
            c.get("creative")
            or cr_entry.get("fileName")
            or existing.get("creativeName")
            or existing.get("creative")
            or ""
        )
        creative_obj_key = (
            c.get("creativeObjectKey")
            or cr_entry.get("objectKey")
            or existing.get("creativeObjectKey")
            or ""
        )
        creative_uploaded_at = (
            c.get("creativeUploadedAt")
            or cr_entry.get("uploadedAt")
            or existing.get("creativeUploadedAt")
            or ""
        )
        creative_is_sb = bool(
            c.get("creativeIsSupabase")
            or cr_entry.get("isSupabase")
            or existing.get("creativeIsSupabase")
            or is_supabase_url(creative_url)
        )

        merged_entry = {
            **existing,
            "campaignId": cid,
            "jobCode": raw_jc,
            "campaignName": c.get("name") or existing.get("campaignName") or cid,
            "brandName": c.get("brand") or c.get("brandName") or existing.get("brandName") or "",
            "location": c.get("location") or existing.get("location") or "Chennai",
            "agencyName": c.get("agencyName") or existing.get("agencyName") or ag.get("name") or "Kraft Media Solutions",
            "agencyCode": c.get("agencyCode") or existing.get("agencyCode") or ag.get("code") or "AGY-4827-1936",
            "creative": creative_name,
            "creativeName": creative_name,
            "creativeUrl": creative_url,
            "brandCreativeUrl": creative_url,
            "creativeObjectKey": creative_obj_key,
            "creativeUploadedAt": creative_uploaded_at,
            "creativeIsSupabase": creative_is_sb,
            "createdAt": existing.get("createdAt") or c.get("createdAt") or now_iso,
            "updatedAt": existing.get("updatedAt") or now_iso,
            "steps": steps,
        }
        if ib_entry:
            merged_entry["ibox"] = ib_entry
            if isinstance(ib_entry.get("days"), dict):
                merged_entry["dailyProofs"] = ib_entry["days"]
        elif existing.get("ibox"):
            merged_entry["ibox"] = existing["ibox"]
        if c.get("ibox") and not merged_entry.get("ibox"):
            merged_entry["ibox"] = c["ibox"]
        merged[cid] = merged_entry
    return merged


def sync_campaigns_to_board_workflow(campaigns: list | None, agency: dict | None = None, extra_wf: dict | None = None) -> dict:
    with _LOCK:
        cur_jbw = read_bucket_json("json_db/board_workflow.json", default={}, force_refresh=True)
        cur_app = read_json_record("app_state.json", default={}, force_refresh=True)
        jdb_cr = read_bucket_json("json_db/brand_creatives.json", default={}, force_refresh=True)
        jdb_ib = read_bucket_json("json_db/ibox_feeds.json", default={}, force_refresh=True)
        cr_map = {
            **(jdb_cr if isinstance(jdb_cr, dict) else {}),
            **(cur_app.get("brandCreativesMap") if isinstance(cur_app, dict) and isinstance(cur_app.get("brandCreativesMap"), dict) else {}),
        }
        ib_map = {
            **(cur_app.get("iboxFeeds") if isinstance(cur_app, dict) and isinstance(cur_app.get("iboxFeeds"), dict) else {}),
            **(jdb_ib if isinstance(jdb_ib, dict) else {}),
        }
        merged = merge_board_workflow_maps(
            cur_jbw if isinstance(cur_jbw, dict) else {},
            cur_app.get("boardWorkflow") if isinstance(cur_app, dict) else {},
        )
        if isinstance(extra_wf, dict):
            merged = merge_board_workflow_maps(merged, extra_wf)
        merged = ensure_workflow_entries_for_campaigns(
            merged,
            campaigns,
            agency,
            brand_creatives_map=cr_map,
            ibox_feeds_map=ib_map,
        )
        write_bucket_json("json_db/board_workflow.json", merged)
        if not isinstance(cur_app, dict):
            cur_app = {}
        cur_app["boardWorkflow"] = merged
        if cr_map:
            cur_app["brandCreativesMap"] = cr_map
        if ib_map:
            cur_app["iboxFeeds"] = ib_map
        write_json_record("app_state.json", cur_app)
        write_bucket_json("json_db/app_state.json", cur_app)
        return merged


# ---------------------------------------------------------------------------
# Unified Record Helpers (mirrored across json_db/ and records/)
# ---------------------------------------------------------------------------

SAMPLE_ASSETS: list[dict[str, Any]] = [
    {"id": "OOH-CH01", "code": "CH17-01-001", "name": "Mount Road Prime Billboard", "brand": "Metro Media Outdoors", "category": "Asset", "type": "Billboard", "location": "Anna Salai, Mount Road, Chennai", "pincode": "600002", "latitude": 13.0604, "longitude": 80.2496, "width": 40, "height": 20, "measurementUnit": "ft", "totalAreaSqFt": 800, "totalAreaSqM": 74.3224, "area": "40 × 20 ft", "pricingRate": 5, "pricingUnit": "per_sq_ft", "pricingUnitLabel": "₹ / Sq. Ft.", "rate": "₹5 / Sq. Ft.", "image": "/static/images/reboard-billboard.jpg?v=20261209d"},
    {"id": "OOH-CH02", "code": "CH17-02-002", "name": "Panagal Park T. Nagar Unipole", "brand": "SouthStar OOH Assets", "category": "Asset", "type": "Unipole", "location": "Panagal Park, T. Nagar, Chennai", "pincode": "600017", "latitude": 13.0418, "longitude": 80.2341, "width": 30, "height": 15, "measurementUnit": "ft", "totalAreaSqFt": 450, "totalAreaSqM": 41.8064, "area": "30 × 15 ft", "pricingRate": 6, "pricingUnit": "per_sq_ft", "pricingUnitLabel": "₹ / Sq. Ft.", "rate": "₹6 / Sq. Ft.", "image": "/static/images/reboard-billboard.jpg?v=20261209d"},
    {"id": "OOH-CH03", "code": "CH17-03-003", "name": "OMR IT Corridor Digital LED", "brand": "Lumino DOOH Network", "category": "Asset", "type": "Digital OOH", "location": "Tidel Park Junction, OMR, Chennai", "pincode": "600113", "latitude": 12.9896, "longitude": 80.2485, "width": 25, "height": 12, "measurementUnit": "ft", "totalAreaSqFt": 300, "totalAreaSqM": 27.8709, "area": "25 × 12 ft", "pricingRate": 12, "pricingUnit": "per_sq_ft", "pricingUnitLabel": "₹ / Sq. Ft.", "rate": "₹12 / Sq. Ft.", "image": "/static/images/reboard-billboard.jpg?v=20261209d"},
    {"id": "OOH-CH04", "code": "CH17-04-004", "name": "Anna Nagar 2nd Avenue Gantry", "brand": "CityGate Outdoor", "category": "Asset", "type": "Gantry", "location": "2nd Avenue Roundtana, Anna Nagar, Chennai", "pincode": "600040", "latitude": 13.0850, "longitude": 80.2101, "width": 50, "height": 10, "measurementUnit": "ft", "totalAreaSqFt": 500, "totalAreaSqM": 46.4515, "area": "50 × 10 ft", "pricingRate": 8, "pricingUnit": "per_sq_ft", "pricingUnitLabel": "₹ / Sq. Ft.", "rate": "₹8 / Sq. Ft.", "image": "/static/images/reboard-billboard.jpg?v=20261209d"},
    {"id": "OOH-CH05", "code": "CH17-05-005", "name": "Guindy Kathipara Transit Arch", "brand": "Chennai Transit Media", "category": "Asset", "type": "Transit", "location": "Kathipara Flyover, Guindy, Chennai", "pincode": "600032", "latitude": 13.0067, "longitude": 80.2063, "width": 35, "height": 15, "measurementUnit": "ft", "totalAreaSqFt": 525, "totalAreaSqM": 48.7741, "area": "35 × 15 ft", "pricingRate": 7, "pricingUnit": "per_sq_ft", "pricingUnitLabel": "₹ / Sq. Ft.", "rate": "₹7 / Sq. Ft.", "image": "/static/images/reboard-billboard.jpg?v=20261209d"},
    {"id": "OOH-CH06", "code": "CH17-06-006", "name": "Velachery Phoenix Mall LED", "brand": "Prime Retail Screens", "category": "Asset", "type": "Mall LED", "location": "Velachery Main Road, Chennai", "pincode": "600042", "latitude": 12.9815, "longitude": 80.2180, "width": 20, "height": 12, "measurementUnit": "ft", "totalAreaSqFt": 240, "totalAreaSqM": 22.2967, "area": "20 × 12 ft", "pricingRate": 15, "pricingUnit": "per_sq_ft", "pricingUnitLabel": "₹ / Sq. Ft.", "rate": "₹15 / Sq. Ft.", "image": "/static/images/reboard-billboard.jpg?v=20261209d"},
    {"id": "OOH-CH07", "code": "CH17-07-007", "name": "Adyar LB Road Bus Shelter", "brand": "Civic Shelter Media", "category": "Asset", "type": "Bus Shelter", "location": "LB Road Signal, Adyar, Chennai", "pincode": "600020", "latitude": 13.0012, "longitude": 80.2565, "width": 12, "height": 6, "measurementUnit": "ft", "totalAreaSqFt": 72, "totalAreaSqM": 6.6890, "area": "12 × 6 ft", "pricingRate": 10, "pricingUnit": "per_sq_ft", "pricingUnitLabel": "₹ / Sq. Ft.", "rate": "₹10 / Sq. Ft.", "image": "/static/images/reboard-billboard.jpg?v=20261209d"},
    {"id": "OOH-CH08", "code": "CH17-08-008", "name": "Porur Bypass Highway Hoarding", "brand": "Highway Vision OOH", "category": "Asset", "type": "Billboard", "location": "Porur Junction Bypass, Chennai", "pincode": "600116", "latitude": 13.0382, "longitude": 80.1565, "width": 40, "height": 20, "measurementUnit": "ft", "totalAreaSqFt": 800, "totalAreaSqM": 74.3224, "area": "40 × 20 ft", "pricingRate": 4, "pricingUnit": "per_sq_ft", "pricingUnitLabel": "₹ / Sq. Ft.", "rate": "₹4 / Sq. Ft.", "image": "/static/images/reboard-billboard.jpg?v=20261209d"},
]

SAMPLE_PARTNERS: list[dict[str, Any]] = [
    {"id": "FAB-001", "category": "Fabricators", "stakeholderType": "fabricator", "name": "Metro Signworks & Fabricators", "contact": "Karthik Raja", "mobile": "+91 98765 43210", "email": "fab@metrosignworks.in", "location": "12 Mount Road, Chennai", "pincode": "600002", "latitude": 13.0604, "longitude": 80.2496, "gst": "33AABCM1234F1Z5", "service": "MS Unipole & Hoarding Frame Fabrication", "pricingRate": 1.5, "pricingUnit": "per_sq_ft", "pricingUnitLabel": "₹ / Sq. Ft.", "rate": "₹1.50 / Sq. Ft."},
    {"id": "FAB-002", "category": "Fabricators", "stakeholderType": "fabricator", "name": "Shree Steel OOH Structures", "contact": "Senthil Nathan", "mobile": "+91 98401 22311", "email": "ops@shreesteelooh.in", "location": "Guindy Industrial Estate, Chennai", "pincode": "600032", "latitude": 13.0067, "longitude": 80.2206, "gst": "33AABCS4412F1Z2", "service": "Heavy Truss, Gantry & ACP Box Fabrication", "pricingRate": 18, "pricingUnit": "per_sq_m", "pricingUnitLabel": "₹ / Sq. Meter", "rate": "₹18 / Sq. Meter"},
    {"id": "PRN-001", "category": "Printers", "stakeholderType": "printer", "name": "Chennai Print Hub", "contact": "Vignesh Babu", "mobile": "+91 98765 54321", "email": "print@chennaiprinthub.in", "location": "24 Anna Salai, Mount Road, Chennai", "pincode": "600002", "latitude": 13.0604, "longitude": 80.2496, "gst": "33AABCC1234A1Z5", "service": "Star Flex & UV Backlit Printing", "pricingRate": 2, "pricingUnit": "per_sq_ft", "pricingUnitLabel": "₹ / Sq. Ft.", "rate": "₹2 / Sq. Ft."},
    {"id": "PRN-002", "category": "Printers", "stakeholderType": "printer", "name": "Apex Large Format Prints", "contact": "Deepa Sundar", "mobile": "+91 98409 77812", "email": "jobs@apexprints.in", "location": "Usman Road, T. Nagar, Chennai", "pincode": "600017", "latitude": 13.0410, "longitude": 80.2335, "gst": "33AABCA8811P1Z9", "service": "Eco-Solvent Vinyl & Anti-Glare Flex Printing", "pricingRate": 22, "pricingUnit": "per_sq_m", "pricingUnitLabel": "₹ / Sq. Meter", "rate": "₹22 / Sq. Meter"},
    {"id": "LOG-001", "category": "Logistics", "stakeholderType": "logistics", "name": "FastMove OOH Logistics", "contact": "Manoj Kumar", "mobile": "+91 98989 89800", "email": "ops@fastmovelogistics.in", "location": "88 GST Road, Guindy, Chennai", "pincode": "600032", "latitude": 13.0067, "longitude": 80.2206, "gst": "33AABCL1234A1Z6", "service": "Flatbed Crane Carrier & Site Delivery", "pricingRate": 15, "pricingUnit": "per_km", "pricingUnitLabel": "₹ / KM", "rate": "₹15 / KM"},
    {"id": "LOG-002", "category": "Logistics", "stakeholderType": "logistics", "name": "SouthWay Freight & Transit", "contact": "Aravind Swamy", "mobile": "+91 97890 44120", "email": "dispatch@southwayfreight.in", "location": "Koyambedu Market Road, Chennai", "pincode": "600107", "latitude": 13.0694, "longitude": 80.1948, "gst": "33AABCS9921L1Z4", "service": "Metro & Inter-City OOH Material Transit", "pricingRate": 18, "pricingUnit": "per_km", "pricingUnitLabel": "₹ / KM", "rate": "₹18 / KM"},
    {"id": "INS-001", "category": "Installers", "stakeholderType": "installer", "name": "Skyline Installers Crew", "contact": "Suresh Kumar", "mobile": "+91 98765 12345", "email": "field@skylineinstallers.in", "location": "15 Usman Road, T. Nagar, Chennai", "pincode": "600017", "latitude": 13.0410, "longitude": 80.2335, "gst": "33AABCI1234A1Z5", "service": "Crane Mounting & Tension Rigging", "pricingRate": 1, "pricingUnit": "per_sq_ft", "pricingUnitLabel": "₹ / Sq. Ft.", "rate": "₹1 / Sq. Ft."},
    {"id": "INS-002", "category": "Installers", "stakeholderType": "installer", "name": "Apex Rigging & Erectors", "contact": "Prakash Vel", "mobile": "+91 98412 66540", "email": "crew@apexrigging.in", "location": "OMR Perungudi, Chennai", "pincode": "600096", "latitude": 12.9654, "longitude": 80.2461, "gst": "33AABCA5544I1Z1", "service": "Hoarding Erection, LED Mounting & Safety Audit", "pricingRate": 12, "pricingUnit": "per_sq_m", "pricingUnitLabel": "₹ / Sq. Meter", "rate": "₹12 / Sq. Meter"},
    {"id": "PRF-001", "category": "Proof Runners", "stakeholderType": "proof_runner", "name": "Ravi Kumar Field Audits", "contact": "Ravi Kumar", "mobile": "+91 98765 43219", "email": "ravi.audits@taaraa.in", "location": "T. Nagar, Chennai", "pincode": "600017", "latitude": 13.0418, "longitude": 80.2341, "gst": "33AABCP1234A1Z7", "service": "Daily QR Scan, GPS & Field Proof Audit", "pricingRate": 50, "pricingUnit": "per_km", "pricingUnitLabel": "₹ / KM", "rate": "₹50 / KM"},
    {"id": "PRF-002", "category": "Proof Runners", "stakeholderType": "proof_runner", "name": "Priya GeoVerify Squad", "contact": "Priya Nair", "mobile": "+91 98407 33190", "email": "verify@geoverifysquad.in", "location": "LB Road, Adyar, Chennai", "pincode": "600020", "latitude": 13.0012, "longitude": 80.2565, "gst": "33AABCG7788P1Z3", "service": "Multi-Angle Billboard Sightline & iSticker Audit", "pricingRate": 52, "pricingUnit": "per_km", "pricingUnitLabel": "₹ / KM", "rate": "₹52 / KM"},
]


def default_workspace() -> dict:
    return {
        "agency": {},
        "agencies": [],
        "signedIn": False,
        "wallet": 0,
        "brands": [],
        "partners": copy.deepcopy(SAMPLE_PARTNERS),
        "assets": copy.deepcopy(SAMPLE_ASSETS),
        "campaigns": [],
        "franchises": [],
        "orders": [],
        "cart": {},
        "lastUpdated": None,
    }


def _merge_campaigns_lists(lists: list[list], wf_map: dict | None = None) -> list:
    by_id: dict = {}
    for arr in lists:
        for item in arr or []:
            if not isinstance(item, dict) or not item.get("id"):
                continue
            cid = str(item["id"])
            prev = by_id.get(cid)
            if not prev:
                by_id[cid] = copy.deepcopy(item)
            else:
                merged = {**prev, **item}
                if prev.get("paid") and not merged.get("paid"):
                    merged["paid"] = True
                winning_url = _pick_winning_creative_url(item.get("creativeUrl"), prev.get("creativeUrl"))
                if winning_url:
                    merged["creativeUrl"] = winning_url
                    if winning_url == prev.get("creativeUrl") and prev.get("creative") and not item.get("creative"):
                        merged["creative"] = prev.get("creative")
                    elif item.get("creative"):
                        merged["creative"] = item.get("creative")
                    elif prev.get("creative"):
                        merged["creative"] = prev.get("creative")
                merged["creativeIsSupabase"] = bool(
                    merged.get("creativeIsSupabase")
                    or prev.get("creativeIsSupabase")
                    or is_supabase_url(merged.get("creativeUrl"))
                )
                if not merged.get("creativeObjectKey") and prev.get("creativeObjectKey"):
                    merged["creativeObjectKey"] = prev["creativeObjectKey"]
                if not merged.get("creativeUploadedAt") and prev.get("creativeUploadedAt"):
                    merged["creativeUploadedAt"] = prev["creativeUploadedAt"]
                by_id[cid] = merged

    if isinstance(wf_map, dict):
        for cid, wf in wf_map.items():
            if not cid or not isinstance(wf, dict):
                continue
            wf_url = _pick_winning_creative_url(wf.get("creativeUrl"), wf.get("brandCreativeUrl"))
            wf_name = wf.get("creativeName") or wf.get("creative") or ""
            if cid not in by_id:
                by_id[cid] = {
                    "id": cid,
                    "jobCode": wf.get("jobCode") or f"JOB-{cid}",
                    "name": wf.get("campaignName") or cid,
                    "brand": wf.get("brandName") or "",
                    "location": wf.get("location") or "Chennai",
                    "agencyName": wf.get("agencyName") or "Kraft Media Solutions",
                    "agencyCode": wf.get("agencyCode") or "AGY-4827-1936",
                    "creative": wf_name,
                    "creativeUrl": wf_url,
                    "creativeObjectKey": wf.get("creativeObjectKey") or "",
                    "creativeUploadedAt": wf.get("creativeUploadedAt") or "",
                    "creativeIsSupabase": bool(wf.get("creativeIsSupabase") or is_supabase_url(wf_url)),
                    "status": "Live" if any((st or {}).get("status") in ("dispatched", "completed") for st in (wf.get("steps") or {}).values()) else "Pending",
                }
            elif wf_url and (not _is_real_creative_url(by_id[cid].get("creativeUrl")) or (is_supabase_url(wf_url) and not is_supabase_url(by_id[cid].get("creativeUrl")))):
                by_id[cid]["creativeUrl"] = wf_url
                if wf_name:
                    by_id[cid]["creative"] = wf_name
                if wf.get("creativeObjectKey"):
                    by_id[cid]["creativeObjectKey"] = wf["creativeObjectKey"]
                if wf.get("creativeUploadedAt"):
                    by_id[cid]["creativeUploadedAt"] = wf["creativeUploadedAt"]
                by_id[cid]["creativeIsSupabase"] = bool(wf.get("creativeIsSupabase") or is_supabase_url(wf_url))
    return list(by_id.values())


def load_workspace(force_refresh: bool = False) -> dict:
    fetched = _parallel_read_json(
        {
            "rec_ws": ("records/workspace.json", {}),
            "jdb_ws": ("json_db/workspace.json", {}),
            "jdb_cmps": ("json_db/campaigns.json", []),
            "jdb_bw": ("json_db/board_workflow.json", {}),
            "rec_disp": ("records/stakeholder_dispatches.json", {}),
            "jdb_disp": ("json_db/stakeholder_dispatches.json", {}),
        },
        force_refresh=force_refresh,
    )
    rec_ws = fetched["rec_ws"]
    jdb_ws = fetched["jdb_ws"]
    jdb_cmps = fetched["jdb_cmps"]
    jdb_bw = fetched["jdb_bw"]
    merged_disp: dict[str, Any] = {
        **(fetched.get("jdb_disp") if isinstance(fetched.get("jdb_disp"), dict) else {}),
        **(fetched.get("rec_disp") if isinstance(fetched.get("rec_disp"), dict) else {}),
    }

    rw = rec_ws if isinstance(rec_ws, dict) else {}
    jw = jdb_ws if isinstance(jdb_ws, dict) else {}
    rw_ts = str(rw.get("lastUpdated") or "")
    jw_ts = str(jw.get("lastUpdated") or "")
    primary, secondary = (rw, jw) if rw_ts >= jw_ts else (jw, rw)

    base = default_workspace()
    for k in ("agency", "agencies", "signedIn", "wallet", "brands", "partners", "assets", "franchises", "orders", "cart", "lastUpdated"):
        val = primary.get(k)
        if not val and secondary.get(k):
            val = secondary.get(k)
        if val is not None:
            base[k] = val

    dispatched_camps = []
    for d_cid, d_obj in merged_disp.items():
        if not isinstance(d_obj, dict):
            continue
        cid = str(d_obj.get("campaignId") or d_obj.get("id") or d_cid or "").strip()
        if not cid:
            continue
        dispatched_camps.append({
            "id": cid,
            "jobCode": _canonical_job_code(cid, str(d_obj.get("jobCode") or "")),
            "name": d_obj.get("campaignName") or d_obj.get("name") or cid,
            "brand": d_obj.get("brandName") or d_obj.get("brand") or "",
            "location": d_obj.get("location") or "Chennai",
            "channel": d_obj.get("channel") or "Billboard",
            "start": d_obj.get("start") or "",
            "end": d_obj.get("end") or "",
            "budget": d_obj.get("budget") or "",
            "assetIds": d_obj.get("assetIds") or [],
            "participants": d_obj.get("participants") or [],
            "agencyName": d_obj.get("agencyName") or "",
            "agencyCode": d_obj.get("agencyCode") or "",
            "creative": d_obj.get("creative") or "",
            "creativeUrl": d_obj.get("creativeUrl") or "",
            "paid": bool(d_obj.get("paid", True)),
            "status": d_obj.get("status") or "Live",
            "pushedToStakeholders": True,
            "pushedToStakeholdersAt": d_obj.get("pushedAt") or d_obj.get("updatedAt") or "",
            "updatedAt": d_obj.get("updatedAt") or d_obj.get("pushedAt") or "",
            "stakeholderStatus": "Dispatched",
            "stakeholderRoles": d_obj.get("roles") or [],
            "roleAssignments": d_obj.get("roleAssignments") or {},
        })

    merged_list = _merge_campaigns_lists(
        [
            dispatched_camps,
            secondary.get("campaigns") or [],
            primary.get("campaigns") or [],
            jdb_cmps if isinstance(jdb_cmps, list) else [],
        ],
        wf_map=jdb_bw if isinstance(jdb_bw, dict) else {},
    )
    for _c in merged_list:
        if isinstance(_c, dict) and _c.get("id"):
            _c["jobCode"] = _canonical_job_code(str(_c["id"]), str(_c.get("jobCode") or ""))
    base["campaigns"] = merged_list
    if not base.get("assets"):
        base["assets"] = copy.deepcopy(SAMPLE_ASSETS)
    else:
        norm_assets = []
        for _a in base["assets"]:
            if isinstance(_a, dict):
                try:
                    norm_assets.append(_pe.normalize_asset_record(_a))
                except Exception:
                    norm_assets.append(_a)
        base["assets"] = norm_assets
    if not base.get("partners"):
        base["partners"] = copy.deepcopy(SAMPLE_PARTNERS)
    else:
        norm_partners = []
        for _p in base["partners"]:
            if isinstance(_p, dict):
                try:
                    norm_partners.append(_pe.normalize_partner_record(_p))
                except Exception:
                    norm_partners.append(_p)
        base["partners"] = norm_partners
    return base


def save_workspace_payload(body: dict) -> tuple[dict, dict]:
    with _LOCK:
        ws = load_workspace(force_refresh=True)
        now_iso = datetime.now(timezone.utc).isoformat()
        updated_at = body.get("lastUpdated") or body.get("updatedAt") or now_iso
        if isinstance(body.get("agency"), dict):
            ws["agency"] = body["agency"]
        if "signedIn" in body:
            ws["signedIn"] = bool(body.get("signedIn", False))
        if "wallet" in body:
            ws["wallet"] = float(body.get("wallet", 0) or 0)
        counts = {}
        for list_key in ("agencies", "brands", "partners", "assets", "campaigns", "franchises", "orders"):
            if list_key in body and isinstance(body.get(list_key), list):
                incoming_clean = [x for x in body[list_key] if isinstance(x, dict)]
                if list_key == "campaigns":
                    sanitized_in = [_sanitize_campaign_dict(x) for x in incoming_clean]
                    existing_ids = {str(x.get("id")) for x in (ws.get("campaigns") or []) if isinstance(x, dict) and x.get("id")}
                    new_ids = {str(x.get("id")) for x in sanitized_in if x.get("id") and str(x.get("id")) not in existing_ids}
                    merged_camps = _merge_campaigns_lists([ws.get("campaigns") or [], sanitized_in])
                    if new_ids:
                        merged_camps = (
                            [x for x in merged_camps if str(x.get("id")) in new_ids]
                            + [x for x in merged_camps if str(x.get("id")) not in new_ids]
                        )
                    ws["campaigns"] = merged_camps
                elif list_key == "assets":
                    ws["assets"] = [_pe.normalize_asset_record(x) for x in incoming_clean]
                elif list_key == "partners":
                    ws["partners"] = [_pe.normalize_partner_record(x) for x in incoming_clean]
                else:
                    ws[list_key] = incoming_clean
                counts[list_key] = len(ws[list_key])
        if "cart" in body:
            ws["cart"] = body.get("cart") or {}
        ws["lastUpdated"] = updated_at

        _parallel_write_json([
            ("records/workspace.json", ws),
            ("json_db/workspace.json", ws),
            ("json_db/campaigns.json", ws.get("campaigns") or []),
        ])
        sync_campaigns_to_board_workflow(ws.get("campaigns") or [], ws.get("agency"))
        _notify_peer_modules(["records/workspace.json", "json_db/workspace.json", "json_db/campaigns.json"])
        return ws, counts


def save_campaign_record(
    campaign: dict,
    agency: dict | None = None,
    creative_data_url: str | None = None,
    creative_file_name: str | None = None,
) -> dict:
    """Atomically save a single campaign, optional creative image, and Board workflow state to Supabase Storage."""
    if not isinstance(campaign, dict):
        raise ValueError("campaign payload must be an object")
    cid = str(campaign.get("id") or "").strip()
    if not cid:
        raise ValueError("campaign.id is required")

    now_iso = datetime.now(timezone.utc).isoformat()
    resolved_jc = str(campaign.get("jobCode") or "").strip() or (
        f"JOB-{cid[4:]}" if cid.startswith("CMP-") else f"JOB-{cid}"
    )

    clean_camp = _sanitize_campaign_dict(campaign)
    clean_camp["id"] = cid
    clean_camp["jobCode"] = resolved_jc
    clean_camp["createdAt"] = clean_camp.get("createdAt") or now_iso
    clean_camp["updatedAt"] = now_iso

    raw_creative_data = (
        creative_data_url
        if isinstance(creative_data_url, str) and creative_data_url.strip().lower().startswith("data:")
        else (
            campaign.get("creativeUrl")
            if isinstance(campaign.get("creativeUrl"), str) and campaign.get("creativeUrl").strip().lower().startswith("data:")
            else ""
        )
    )
    if raw_creative_data:
        try:
            header, b64_part = raw_creative_data.split(",", 1)
            m_mime = re.match(r"data:([^;]+);", header, re.IGNORECASE)
            mime_type = m_mime.group(1) if m_mime else "image/png"
            raw_bytes = base64.b64decode(b64_part)
            ext = (mime_type.split("/")[-1] or "jpg").replace("jpeg", "jpg")
            if "+" in ext:
                ext = ext.split("+")[0]
            orig_name = (creative_file_name or clean_camp.get("creative") or f"creative.{ext}").strip()
            stem = re.sub(r"[^a-zA-Z0-9._-]", "_", orig_name.rsplit(".", 1)[0])[:48] or "creative"
            ts_ms = int(time.time() * 1000)
            obj_key = f"taaraa_os/campaigns/{cid}/creative/{stem}_{ts_ms}.{ext}"
            ok, pub_url, final_key, err = upload_image_bytes(raw_bytes, obj_key, mime_type)
            if ok and pub_url:
                clean_camp["creative"] = orig_name
                clean_camp["creativeUrl"] = pub_url
                clean_camp["creativeObjectKey"] = final_key
                clean_camp["creativeUploadedAt"] = now_iso
                clean_camp["creativeIsSupabase"] = True
            else:
                os.makedirs(MEDIA_DIR, exist_ok=True)
                local_name = re.sub(r"[^a-zA-Z0-9._-]", "_", f"{cid}_{stem}_{ts_ms}.{ext}")
                local_path = os.path.join(MEDIA_DIR, local_name)
                with open(local_path, "wb") as lf:
                    lf.write(raw_bytes)
                clean_camp["creative"] = orig_name
                clean_camp["creativeUrl"] = f"/media/{local_name}"
                clean_camp["creativeObjectKey"] = obj_key
                clean_camp["creativeUploadedAt"] = now_iso
                clean_camp["creativeIsSupabase"] = False
        except Exception as img_err:
            print(f"[save_campaign_record] Creative upload skipped for {cid}: {img_err}")

    with _LOCK:
        fetched = _parallel_read_json(
            {
                "rec_ws": ("records/workspace.json", {}),
                "jdb_ws": ("json_db/workspace.json", {}),
                "jdb_cmps": ("json_db/campaigns.json", []),
                "jdb_bw": ("json_db/board_workflow.json", {}),
                "rec_app": ("records/app_state.json", {}),
                "jdb_cr": ("json_db/brand_creatives.json", {}),
                "jdb_ib": ("json_db/ibox_feeds.json", {}),
            },
            force_refresh=True,
        )
        rw = fetched["rec_ws"] if isinstance(fetched["rec_ws"], dict) else {}
        jw = fetched["jdb_ws"] if isinstance(fetched["jdb_ws"], dict) else {}
        rw_ts = str(rw.get("lastUpdated") or "")
        jw_ts = str(jw.get("lastUpdated") or "")
        primary, secondary = (rw, jw) if rw_ts >= jw_ts else (jw, rw)

        ws = default_workspace()
        for k in ("agency", "agencies", "signedIn", "wallet", "brands", "partners", "assets", "franchises", "orders", "cart", "lastUpdated"):
            val = primary.get(k)
            if not val and secondary.get(k):
                val = secondary.get(k)
            if val is not None:
                ws[k] = val
        if isinstance(agency, dict) and agency:
            ws["agency"] = {**(ws.get("agency") if isinstance(ws.get("agency"), dict) else {}), **agency}

        merged_camps = _merge_campaigns_lists(
            [
                secondary.get("campaigns") or [],
                primary.get("campaigns") or [],
                fetched["jdb_cmps"] if isinstance(fetched["jdb_cmps"], list) else [],
                [clean_camp],
            ],
            wf_map=fetched["jdb_bw"] if isinstance(fetched["jdb_bw"], dict) else {},
        )
        prior_existing = next(
            (x for x in (primary.get("campaigns") or secondary.get("campaigns") or []) if isinstance(x, dict) and str(x.get("id")) == cid),
            None,
        )
        final_camp = next((x for x in merged_camps if str(x.get("id")) == cid), clean_camp)

        # Centralized Backend Campaign Pricing Engine + Immutable Historical Snapshot
        is_locked_historical = bool(
            prior_existing
            and isinstance(prior_existing.get("pricingSnapshot"), dict)
            and (prior_existing.get("paid") or str(prior_existing.get("status") or "").lower() in ("approved", "live", "completed"))
        )
        if is_locked_historical:
            final_camp["pricingSnapshot"] = prior_existing["pricingSnapshot"]
            if prior_existing.get("budget"):
                final_camp["budget"] = prior_existing["budget"]
        else:
            sel_asset_ids = [str(aid) for aid in (final_camp.get("assetIds") or []) if aid]
            sel_partner_ids = [str(pid) for pid in (final_camp.get("participants") or []) if pid]
            if sel_asset_ids:
                ws_assets = [a for a in (ws.get("assets") or []) if isinstance(a, dict)]
                ws_partners = [p for p in (ws.get("partners") or []) if isinstance(p, dict)]
                asset_by_id = {str(a.get("id")): a for a in ws_assets if a.get("id")}
                partner_by_id = {str(p.get("id")): p for p in ws_partners if p.get("id")}
                matched_assets = [asset_by_id[aid] for aid in sel_asset_ids if aid in asset_by_id]
                matched_partners = [partner_by_id[pid] for pid in sel_partner_ids if pid in partner_by_id]
                if matched_assets:
                    pricing_res = _pe.calculate_campaign_pricing(
                        assets=matched_assets,
                        participants=matched_partners,
                        start_date=final_camp.get("start"),
                        end_date=final_camp.get("end"),
                        campaign_days=final_camp.get("campaignDays"),
                        logistics_recurring=bool(final_camp.get("logisticsRecurring", False)),
                        proof_runner_recurring=bool(final_camp.get("proofRunnerRecurring", False)),
                    )
                    if not pricing_res.get("success"):
                        raise ValueError("; ".join(pricing_res.get("errors") or ["Pricing calculation failed."]))
                    final_camp["pricingSnapshot"] = pricing_res["snapshot"]
                    final_camp["budget"] = f"{pricing_res['totals']['grandTotal']:.2f}"
                    final_camp["campaignDays"] = pricing_res["campaignDays"]
        # Attach unified 3-module identity & QR links (Agency ID <-> Campaign ID <-> Stakeholder IDs <-> QR)
        try:
            _ag_accs = _load_agency_accounts(force_refresh=False)
            _st_users = _load_stakeholder_users(force_refresh=False)
            _qr_logs = _load_qr_activation_logs(force_refresh=False)
            _cur_reg = read_json_record("identity_registry.json", default={}, force_refresh=False)
            _all_agencies = list(_ag_accs) + [a for a in (ws.get("agencies") or []) if isinstance(a, dict)]
            _id_links = _tid.resolve_campaign_identity_links(
                final_camp,
                agencies=_all_agencies,
                stakeholder_users=_st_users,
                qr_logs=_qr_logs,
                existing_registry=_cur_reg if isinstance(_cur_reg, dict) else {},
            )
            final_camp = {
                **final_camp,
                "agencyId": _id_links["agencyId"],
                "agencyCode": _id_links["agencyId"],
                "agencyName": _id_links["agencyName"],
                "agencyStakeholderId": _id_links["agencyStakeholderId"],
                "stakeholderLinks": _id_links["stakeholderLinks"],
                "stakeholderIds": _id_links["stakeholderIds"],
                "qrBinding": _id_links["qrBinding"],
                "identityMatch": _id_links["identityMatch"],
            }
        except Exception:
            _id_links = None
        camps = [final_camp] + [x for x in merged_camps if str(x.get("id")) != cid]
        ws["campaigns"] = camps
        ws["lastUpdated"] = now_iso

        cur_app = fetched["rec_app"] if isinstance(fetched["rec_app"], dict) else {}
        cr_map = {
            **(fetched["jdb_cr"] if isinstance(fetched["jdb_cr"], dict) else {}),
            **(cur_app.get("brandCreativesMap") if isinstance(cur_app.get("brandCreativesMap"), dict) else {}),
        }
        ib_map = {
            **(cur_app.get("iboxFeeds") if isinstance(cur_app.get("iboxFeeds"), dict) else {}),
            **(fetched["jdb_ib"] if isinstance(fetched["jdb_ib"], dict) else {}),
        }

        final_url = final_camp.get("creativeUrl") or ""
        final_is_sb = bool(final_camp.get("creativeIsSupabase") or is_supabase_url(final_url))
        brand_nm = str(final_camp.get("brand") or "").strip()
        camp_nm = str(final_camp.get("name") or cid).strip()
        if _is_real_creative_url(final_url):
            cr_entry = {
                "campaignId": cid,
                "jobCode": resolved_jc,
                "brandName": brand_nm,
                "campaignName": camp_nm,
                "fileName": final_camp.get("creative") or "Ad Creative",
                "imageUrl": final_url,
                "supabaseUrl": final_url if final_is_sb else "",
                "objectKey": final_camp.get("creativeObjectKey") or "",
                "isSupabase": final_is_sb,
                "uploadedAt": final_camp.get("creativeUploadedAt") or now_iso,
            }
            cr_map[f"id:{cid}"] = cr_entry
            if resolved_jc:
                cr_map[f"job:{resolved_jc}"] = cr_entry
            norm_b = re.sub(r"\s+", " ", brand_nm.lower()).strip()
            if norm_b:
                cr_map[f"brand:{norm_b}"] = cr_entry
            norm_c = re.sub(r"\s+", " ", camp_nm.lower()).strip()
            if norm_c:
                cr_map[f"campaign:{norm_c}"] = cr_entry

        merged_bw = merge_board_workflow_maps(
            fetched["jdb_bw"] if isinstance(fetched["jdb_bw"], dict) else {},
            cur_app.get("boardWorkflow") if isinstance(cur_app.get("boardWorkflow"), dict) else {},
        )
        merged_bw = ensure_workflow_entries_for_campaigns(
            merged_bw,
            camps,
            ws.get("agency"),
            brand_creatives_map=cr_map,
            ibox_feeds_map=ib_map,
        )
        raw_prev_entry = merged_bw.get(cid)
        prev_entry: dict[str, Any] = raw_prev_entry if isinstance(raw_prev_entry, dict) else {}
        board_entry = {
            **prev_entry,
            "campaignId": cid,
            "jobCode": resolved_jc,
            "campaignName": camp_nm,
            "brandName": brand_nm or prev_entry.get("brandName") or "",
            "location": final_camp.get("location") or prev_entry.get("location") or "Chennai",
            "channel": final_camp.get("channel") or prev_entry.get("channel") or "Billboard",
            "status": final_camp.get("status") or prev_entry.get("status") or "Pending",
            "paid": bool(final_camp.get("paid", False)),
            "budget": final_camp.get("budget") or prev_entry.get("budget") or "",
            "start": final_camp.get("start") or prev_entry.get("start") or "",
            "end": final_camp.get("end") or prev_entry.get("end") or "",
            "assetIds": final_camp.get("assetIds") or prev_entry.get("assetIds") or [],
            "participants": final_camp.get("participants") or prev_entry.get("participants") or [],
            "agencyId": final_camp.get("agencyId") or final_camp.get("agencyCode") or prev_entry.get("agencyId") or "",
            "agencyCode": final_camp.get("agencyCode") or final_camp.get("agencyId") or prev_entry.get("agencyCode") or "",
            "agencyName": final_camp.get("agencyName") or prev_entry.get("agencyName") or "",
            "agencyStakeholderId": final_camp.get("agencyStakeholderId") or prev_entry.get("agencyStakeholderId") or "",
            "stakeholderLinks": final_camp.get("stakeholderLinks") or prev_entry.get("stakeholderLinks") or {},
            "stakeholderIds": final_camp.get("stakeholderIds") or prev_entry.get("stakeholderIds") or [],
            "qrBinding": final_camp.get("qrBinding") or prev_entry.get("qrBinding") or {},
            "identityMatch": final_camp.get("identityMatch") or prev_entry.get("identityMatch") or {},
            "notify": final_camp.get("notify") or prev_entry.get("notify") or "Email",
            "updatedAt": now_iso,
        }
        ordered_bw = {cid: board_entry}
        for k, v in merged_bw.items():
            if k != cid:
                ordered_bw[k] = v

        next_app = {
            **cur_app,
            "boardWorkflow": ordered_bw,
            "brandCreativesMap": cr_map,
            "iboxFeeds": ib_map,
        }
        if _is_real_creative_url(final_url):
            next_app["brandCreativeUrl"] = final_url

        write_tasks = [
            (f"taaraa_os/campaigns/{cid}/campaign.json", final_camp),
            ("json_db/campaigns.json", camps),
            ("json_db/workspace.json", ws),
            ("records/workspace.json", ws),
            ("json_db/board_workflow.json", ordered_bw),
            ("json_db/app_state.json", next_app),
            ("records/app_state.json", next_app),
        ]
        if cr_map:
            write_tasks.append(("json_db/brand_creatives.json", cr_map))
        try:
            _new_reg = _tid.rebuild_identity_registry(
                agency_accounts=_load_agency_accounts(force_refresh=False),
                workspace_agencies=ws.get("agencies") if isinstance(ws.get("agencies"), list) else [],
                stakeholder_users=_load_stakeholder_users(force_refresh=False),
                campaigns=camps,
                qr_logs=_load_qr_activation_logs(force_refresh=False),
                existing_registry=read_json_record("identity_registry.json", default={}, force_refresh=False),
            )
            write_tasks.append((_tid.IDENTITY_REGISTRY_RECORDS_PATH, _new_reg))
            write_tasks.append((_tid.IDENTITY_REGISTRY_JSONDB_PATH, _new_reg))
        except Exception:
            pass
        _parallel_write_json(write_tasks)
        _bump_sync_version("campaign_saved")
        _notify_peer_modules([
            f"taaraa_os/campaigns/{cid}/campaign.json",
            "json_db/campaigns.json",
            "json_db/workspace.json",
            "records/workspace.json",
            "json_db/board_workflow.json",
            "records/app_state.json",
            _tid.IDENTITY_REGISTRY_RECORDS_PATH,
            _tid.IDENTITY_REGISTRY_JSONDB_PATH,
        ])

        try:
            append_workflow_event({
                "eventType": "CAMPAIGN_SAVED_SUPABASE",
                "campaignId": cid,
                "jobCode": resolved_jc,
                "brand": brand_nm,
                "details": {
                    "campaignName": camp_nm,
                    "status": final_camp.get("status") or "Pending",
                    "creativeUrl": final_url,
                    "storageKey": f"taaraa_os/campaigns/{cid}/campaign.json",
                },
            })
        except Exception:
            pass

        with _LOCAL_STORE_LOCK:
            saved_locally = any(
                p in _LOCAL_PENDING_SYNC
                for p in (
                    f"taaraa_os/campaigns/{cid}/campaign.json",
                    "json_db/campaigns.json",
                    "records/workspace.json",
                )
            )
        return {
            "success": True,
            "persisted": True,
            "savedLocally": saved_locally,
            "cloudSyncPending": saved_locally,
            "campaign": final_camp,
            "boardWorkflowEntry": board_entry,
            "creativeUrl": final_url,
            "creativeIsSupabase": final_is_sb,
            "storageKey": f"taaraa_os/campaigns/{cid}/campaign.json",
            "totalCampaigns": len(camps),
            "boardWorkflowCount": len(ordered_bw),
        }


def delete_campaign_record(campaign_id: str) -> dict:
    """Permanently delete a campaign across workspace, campaigns, workflow, dispatches, iBox, creatives & pipelines."""
    cid = str(campaign_id or "").strip()
    if not cid:
        raise ValueError("campaignId is required")

    now_iso = datetime.now(timezone.utc).isoformat()
    with _LOCK:
        fetched = _parallel_read_json(
            {
                "rec_ws": ("records/workspace.json", {}),
                "jdb_ws": ("json_db/workspace.json", {}),
                "jdb_cmps": ("json_db/campaigns.json", []),
                "jdb_bw": ("json_db/board_workflow.json", {}),
                "rec_app": ("records/app_state.json", {}),
                "jdb_app": ("json_db/app_state.json", {}),
                "jdb_cr": ("json_db/brand_creatives.json", {}),
                "rec_disp": ("records/stakeholder_dispatches.json", {}),
                "jdb_disp": ("json_db/stakeholder_dispatches.json", {}),
                "rec_ib": ("records/ibox_feeds.json", {}),
                "jdb_ib": ("json_db/ibox_feeds.json", {}),
                "rec_p": ("records/pipelines.json", {}),
                "jdb_p": ("json_db/pipelines.json", {}),
            },
            force_refresh=True,
        )

        rw = dict(fetched["rec_ws"]) if isinstance(fetched["rec_ws"], dict) else default_workspace()
        jw = dict(fetched["jdb_ws"]) if isinstance(fetched["jdb_ws"], dict) else default_workspace()
        merged_camps = _merge_campaigns_lists(
            [
                jw.get("campaigns") or [],
                rw.get("campaigns") or [],
                fetched["jdb_cmps"] if isinstance(fetched["jdb_cmps"], list) else [],
            ],
            wf_map=None,
        )
        deleted_camp = next((c for c in merged_camps if isinstance(c, dict) and str(c.get("id")) == cid), None)
        remaining_camps = [c for c in merged_camps if isinstance(c, dict) and str(c.get("id")) != cid]

        rw["campaigns"] = [c for c in (rw.get("campaigns") or []) if isinstance(c, dict) and str(c.get("id")) != cid]
        jw["campaigns"] = [c for c in (jw.get("campaigns") or []) if isinstance(c, dict) and str(c.get("id")) != cid]
        rw["lastUpdated"] = now_iso
        jw["lastUpdated"] = now_iso

        jdb_bw = dict(fetched["jdb_bw"]) if isinstance(fetched["jdb_bw"], dict) else {}
        jdb_bw.pop(cid, None)

        rec_app = dict(fetched["rec_app"]) if isinstance(fetched["rec_app"], dict) else {}
        jdb_app = dict(fetched["jdb_app"]) if isinstance(fetched["jdb_app"], dict) else {}
        for app_doc in (rec_app, jdb_app):
            if isinstance(app_doc.get("boardWorkflow"), dict):
                bw_copy = dict(app_doc["boardWorkflow"])
                bw_copy.pop(cid, None)
                app_doc["boardWorkflow"] = bw_copy
            if isinstance(app_doc.get("iboxFeeds"), dict):
                ib_copy = dict(app_doc["iboxFeeds"])
                ib_copy.pop(cid, None)
                app_doc["iboxFeeds"] = ib_copy
            if isinstance(app_doc.get("brandCreativesMap"), dict):
                app_doc["brandCreativesMap"] = {
                    k: v
                    for k, v in app_doc["brandCreativesMap"].items()
                    if k != f"id:{cid}" and not (isinstance(v, dict) and str(v.get("campaignId") or "") == cid)
                }

        cr_map = {
            k: v
            for k, v in (fetched["jdb_cr"] if isinstance(fetched["jdb_cr"], dict) else {}).items()
            if k != f"id:{cid}" and not (isinstance(v, dict) and str(v.get("campaignId") or "") == cid)
        }
        rec_disp = dict(fetched["rec_disp"]) if isinstance(fetched["rec_disp"], dict) else {}
        jdb_disp = dict(fetched["jdb_disp"]) if isinstance(fetched["jdb_disp"], dict) else {}
        rec_disp.pop(cid, None)
        jdb_disp.pop(cid, None)

        rec_ib = dict(fetched["rec_ib"]) if isinstance(fetched["rec_ib"], dict) else {}
        jdb_ib = dict(fetched["jdb_ib"]) if isinstance(fetched["jdb_ib"], dict) else {}
        rec_ib.pop(cid, None)
        jdb_ib.pop(cid, None)

        rec_p = dict(fetched["rec_p"]) if isinstance(fetched["rec_p"], dict) else {}
        jdb_p = dict(fetched["jdb_p"]) if isinstance(fetched["jdb_p"], dict) else {}
        rec_p.pop(cid, None)
        jdb_p.pop(cid, None)

        _parallel_write_json([
            ("records/workspace.json", rw),
            ("json_db/workspace.json", jw),
            ("json_db/campaigns.json", remaining_camps),
            ("json_db/board_workflow.json", jdb_bw),
            ("records/app_state.json", rec_app),
            ("json_db/app_state.json", jdb_app),
            ("json_db/brand_creatives.json", cr_map),
            ("records/stakeholder_dispatches.json", rec_disp),
            ("json_db/stakeholder_dispatches.json", jdb_disp),
            ("records/ibox_feeds.json", rec_ib),
            ("json_db/ibox_feeds.json", jdb_ib),
            ("records/pipelines.json", rec_p),
            ("json_db/pipelines.json", jdb_p),
        ])
        _notify_peer_modules([
            "records/workspace.json",
            "json_db/workspace.json",
            "json_db/campaigns.json",
            "json_db/board_workflow.json",
            "records/stakeholder_dispatches.json",
            "records/app_state.json",
        ])
        try:
            delete_documents([f"taaraa_os/campaigns/{cid}/campaign.json"])
        except Exception:
            pass
        try:
            append_workflow_event({
                "eventType": "CAMPAIGN_DELETED",
                "campaignId": cid,
                "jobCode": (deleted_camp or {}).get("jobCode") or "",
                "brand": (deleted_camp or {}).get("brand") or "",
                "details": {
                    "campaignName": (deleted_camp or {}).get("name") or cid,
                    "deletedAt": now_iso,
                },
            })
        except Exception:
            pass

        return {
            "success": True,
            "deleted": True,
            "campaignId": cid,
            "remainingCampaigns": len(remaining_camps),
        }


def load_pipelines(force_refresh: bool = False) -> dict:
    fetched = _parallel_read_json(
        {
            "rec_p": ("records/pipelines.json", {}),
            "jdb_p": ("json_db/pipelines.json", {}),
        },
        force_refresh=force_refresh,
    )
    rec_p = fetched["rec_p"]
    jdb_p = fetched["jdb_p"]
    out = {}
    if isinstance(jdb_p, dict):
        out.update(jdb_p)
    if isinstance(rec_p, dict):
        out.update(rec_p)
    return out


def save_pipeline_doc(campaign_id: str, doc_to_save: dict) -> dict:
    with _LOCK:
        pipelines = load_pipelines(force_refresh=True)
        pipelines[campaign_id] = doc_to_save
        write_json_record("pipelines.json", pipelines)
        write_bucket_json("json_db/pipelines.json", pipelines)
    return doc_to_save


def load_stakeholder(role: str, force_refresh: bool = False) -> dict:
    safe_role = normalize_role(role)
    if not safe_role:
        return {}
    fetched = _parallel_read_json(
        {
            "rec_doc": (f"records/stakeholders/{safe_role}.json", {}),
            "jdb_jobs": (f"json_db/stakeholders/{safe_role}/jobs.json", {}),
            "jdb_prof": (f"json_db/stakeholders/{safe_role}/profile.json", {}),
        },
        force_refresh=force_refresh,
    )
    rec_doc = fetched["rec_doc"]
    jdb_jobs = fetched["jdb_jobs"]
    jdb_prof = fetched["jdb_prof"]

    out = rec_doc if isinstance(rec_doc, dict) else {}
    if isinstance(jdb_prof, dict) and jdb_prof and not out.get("profile"):
        out["profile"] = jdb_prof
    rec_jobs = out.get("jobs") if isinstance(out.get("jobs"), dict) else {}
    if isinstance(jdb_jobs, dict) and jdb_jobs:
        if not rec_jobs:
            out["jobs"] = jdb_jobs
        else:
            # Merge completedJobs and proof maps cleanly so Board completions appear in Main Site too
            comp_list = list(rec_jobs.get("completedJobs") or [])
            seen_comp = {str(c.get("id")) for c in comp_list if isinstance(c, dict) and c.get("id")}
            for c in (jdb_jobs.get("completedJobs") or []):
                if isinstance(c, dict) and c.get("id") and str(c["id"]) not in seen_comp:
                    comp_list.append(c)
                    seen_comp.add(str(c["id"]))
            out["jobs"] = {
                **jdb_jobs,
                **rec_jobs,
                "completedJobs": comp_list[:35],
                "acceptedAgencyJobIds": {**(jdb_jobs.get("acceptedAgencyJobIds") or {}), **(rec_jobs.get("acceptedAgencyJobIds") or {})},
                "completedAgencyJobIds": {**(jdb_jobs.get("completedAgencyJobIds") or {}), **(rec_jobs.get("completedAgencyJobIds") or {})},
                "jobCompletionProofs": {**(jdb_jobs.get("jobCompletionProofs") or {}), **(rec_jobs.get("jobCompletionProofs") or {})},
                "jobInstallerProofs": {**(jdb_jobs.get("jobInstallerProofs") or {}), **(rec_jobs.get("jobInstallerProofs") or {})},
            }
    if out:
        out.setdefault("role", safe_role)
    return out


def save_stakeholder(role: str, body: dict) -> dict:
    safe_role = normalize_role(role)
    if not safe_role:
        raise ValueError("Invalid stakeholder role")
    with _LOCK:
        cur = load_stakeholder(safe_role, force_refresh=True)
        if "profile" in body and isinstance(body["profile"], dict):
            cur["profile"] = {k: v for k, v in body["profile"].items() if k != "_id"}
            write_bucket_json(f"json_db/stakeholders/{safe_role}/profile.json", cur["profile"])
        if "jobs" in body and isinstance(body["jobs"], dict):
            jobs_in = body["jobs"]
            completed_jobs = jobs_in.get("completedJobs")
            if isinstance(completed_jobs, list):
                completed_jobs = completed_jobs[:35]
            cur["jobs"] = {
                "role": safe_role,
                "completedJobs": completed_jobs if isinstance(completed_jobs, list) else [],
                "completedAgencyJobIds": jobs_in.get("completedAgencyJobIds") or {},
                "acceptedAgencyJobIds": jobs_in.get("acceptedAgencyJobIds") or {},
                "individualJobs": jobs_in.get("individualJobs") or [],
                "incomingAgencyJobs": jobs_in.get("incomingAgencyJobs") if isinstance(jobs_in.get("incomingAgencyJobs"), list) else ((cur.get("jobs") or {}).get("incomingAgencyJobs") or []),
                "customBillboardPhotos": jobs_in.get("customBillboardPhotos") or {},
                "customBillboardSpecs": jobs_in.get("customBillboardSpecs") or {},
                "jobCompletionProofs": jobs_in.get("jobCompletionProofs") or {},
                "jobInstallerProofs": jobs_in.get("jobInstallerProofs") or {},
                "indCompletionProofs": jobs_in.get("indCompletionProofs") or {},
                "indInstallerProofs": jobs_in.get("indInstallerProofs") or {},
                "proofRunnerState": jobs_in.get("proofRunnerState") or {},
            }
            write_bucket_json(f"json_db/stakeholders/{safe_role}/jobs.json", cur["jobs"])
        cur["role"] = safe_role
        cur["updatedAt"] = datetime.now(timezone.utc).isoformat()
        write_json_record(f"stakeholders/{safe_role}.json", cur)
        return cur


def _upsert_campaign_job_list(items: list | None, entry: dict) -> list:
    cid = str(entry.get("campaignId") or entry.get("id") or "").strip()
    out = [dict(entry)]
    for item in items or []:
        if not isinstance(item, dict):
            continue
        item_cid = str(item.get("campaignId") or item.get("id") or "").strip()
        if item_cid and item_cid == cid:
            continue
        out.append(item)
    return out[:60]


def load_stakeholder_dispatches(force_refresh: bool = False) -> dict:
    fetched = _parallel_read_json(
        {
            "rec_d": ("records/stakeholder_dispatches.json", {}),
            "jdb_d": ("json_db/stakeholder_dispatches.json", {}),
        },
        force_refresh=force_refresh,
    )
    rec_d = fetched["rec_d"] if isinstance(fetched["rec_d"], dict) else {}
    jdb_d = fetched["jdb_d"] if isinstance(fetched["jdb_d"], dict) else {}
    merged: dict = {}
    for cid in set(rec_d.keys()) | set(jdb_d.keys()):
        if not cid:
            continue
        ra = rec_d.get(cid) if isinstance(rec_d.get(cid), dict) else {}
        jb = jdb_d.get(cid) if isinstance(jdb_d.get(cid), dict) else {}
        if not ra:
            merged[cid] = copy.deepcopy(jb)
        elif not jb:
            merged[cid] = copy.deepcopy(ra)
        else:
            ta = str(ra.get("updatedAt") or ra.get("pushedAt") or "")
            tb = str(jb.get("updatedAt") or jb.get("pushedAt") or "")
            merged[cid] = copy.deepcopy({**jb, **ra} if ta >= tb else {**ra, **jb})
    return merged


def push_campaign_to_stakeholders(
    campaign_id: str,
    campaign_payload: dict | None = None,
    agency: dict | None = None,
    roles: list[str] | None = None,
) -> dict:
    """Persist a live campaign and dispatch structured work orders across all stakeholder roles."""
    cid = str(campaign_id or (campaign_payload or {}).get("id") or "").strip()
    if not cid:
        raise ValueError("campaignId is required")

    ws_existing = load_workspace(force_refresh=False)
    existing_camp = next(
        (x for x in (ws_existing.get("campaigns") or []) if isinstance(x, dict) and str(x.get("id") or "") == cid),
        None,
    )
    merged_input: dict = {}
    if isinstance(existing_camp, dict):
        merged_input.update(existing_camp)
    if isinstance(campaign_payload, dict):
        merged_input.update(campaign_payload)
    merged_input["id"] = cid
    if not merged_input.get("name") and not existing_camp:
        raise ValueError(f"Campaign {cid} not found")

    target_roles: list[str] = []
    if isinstance(roles, list):
        for r in roles:
            nr = normalize_role(r)
            if nr and nr not in target_roles:
                target_roles.append(nr)
    if not target_roles:
        target_roles = [str(m["role"]) for m in BOARD_PROCESS_SEQUENCE]

    now_iso = datetime.now(timezone.utc).isoformat()
    cur_status = str(merged_input.get("status") or "").strip()
    next_status = "Completed" if cur_status == "Completed" else "Live"
    merged_input["status"] = next_status
    merged_input["progress"] = int(merged_input.get("progress") or 1)
    merged_input["proofDay"] = int(merged_input.get("proofDay") or 1)
    merged_input["pushedToStakeholders"] = True
    merged_input["pushedToStakeholdersAt"] = now_iso
    merged_input["stakeholderStatus"] = "Dispatched"
    merged_input["stakeholderRoles"] = target_roles

    save_res = save_campaign_record(merged_input, agency=agency)
    final_camp = save_res.get("campaign") or merged_input
    resolved_jc = str(final_camp.get("jobCode") or "").strip() or (
        f"JOB-{cid[4:]}" if cid.startswith("CMP-") else f"JOB-{cid}"
    )

    _stk_links_map = final_camp.get("stakeholderLinks") if isinstance(final_camp.get("stakeholderLinks"), dict) else {}
    _qr_bind = final_camp.get("qrBinding") if isinstance(final_camp.get("qrBinding"), dict) else {}
    _id_match = final_camp.get("identityMatch") if isinstance(final_camp.get("identityMatch"), dict) else {}
    seq_by_role = {m["role"]: m for m in BOARD_PROCESS_SEQUENCE}
    role_assignments = {
        r: {
            "step": (seq_by_role.get(r) or {}).get("step", 0),
            "role": r,
            "label": (seq_by_role.get(r) or {}).get("label", r.title()),
            "processLabel": (seq_by_role.get(r) or {}).get("processLabel", ""),
            "stakeholderId": (_stk_links_map.get(r) or {}).get("stakeholderId") or "",
            "businessName": (_stk_links_map.get(r) or {}).get("businessName") or "",
            "agencyId": final_camp.get("agencyId") or final_camp.get("agencyCode") or (agency or {}).get("code") or "",
            "status": "dispatched",
            "assignedAt": now_iso,
        }
        for r in target_roles
    }

    dispatch_entry = {
        "campaignId": cid,
        "id": cid,
        "jobCode": resolved_jc,
        "campaignName": final_camp.get("name") or cid,
        "brandName": final_camp.get("brand") or final_camp.get("brandName") or "",
        "agencyName": final_camp.get("agencyName") or (agency or {}).get("name") or "",
        "agencyId": final_camp.get("agencyId") or final_camp.get("agencyCode") or (agency or {}).get("code") or "",
        "agencyCode": final_camp.get("agencyCode") or final_camp.get("agencyId") or (agency or {}).get("code") or "",
        "agencyStakeholderId": final_camp.get("agencyStakeholderId") or (agency or {}).get("agencyStakeholderId") or "",
        "stakeholderLinks": _stk_links_map,
        "stakeholderIds": final_camp.get("stakeholderIds") or [],
        "qrBinding": _qr_bind,
        "identityMatch": _id_match,
        "location": final_camp.get("location") or "Chennai",
        "channel": final_camp.get("channel") or "Billboard",
        "budget": final_camp.get("budget") or "",
        "start": final_camp.get("start") or "",
        "end": final_camp.get("end") or "",
        "status": final_camp.get("status") or "Live",
        "paid": bool(final_camp.get("paid", False)),
        "creative": final_camp.get("creative") or "",
        "creativeUrl": final_camp.get("creativeUrl") or "",
        "assetIds": final_camp.get("assetIds") or [],
        "participants": final_camp.get("participants") or [],
        "roles": target_roles,
        "stakeholderStatus": "Dispatched",
        "pushedAt": now_iso,
        "updatedAt": now_iso,
        "roleAssignments": role_assignments,
    }

    with _LOCK:
        cur_dispatches = load_stakeholder_dispatches(force_refresh=True)
        ordered_dispatches = {cid: dispatch_entry}
        for k, v in cur_dispatches.items():
            if k != cid:
                ordered_dispatches[k] = v

        fetched = _parallel_read_json(
            {
                "jdb_bw": ("json_db/board_workflow.json", {}),
                "rec_app": ("records/app_state.json", {}),
                "jdb_app": ("json_db/app_state.json", {}),
            },
            force_refresh=True,
        )
        cur_jbw = fetched["jdb_bw"] if isinstance(fetched["jdb_bw"], dict) else {}
        cur_app = fetched["rec_app"] if isinstance(fetched["rec_app"], dict) else {}
        cur_jdb_app = fetched["jdb_app"] if isinstance(fetched["jdb_app"], dict) else {}

        merged_bw = merge_board_workflow_maps(
            cur_jbw,
            cur_app.get("boardWorkflow") if isinstance(cur_app.get("boardWorkflow"), dict) else {},
        )
        raw_bw = merged_bw.get(cid)
        bw_entry: dict[str, Any] = copy.deepcopy(raw_bw) if isinstance(raw_bw, dict) else {}
        bw_entry.update({
            "campaignId": cid,
            "jobCode": resolved_jc,
            "campaignName": dispatch_entry["campaignName"],
            "brandName": dispatch_entry["brandName"],
            "location": dispatch_entry["location"],
            "channel": dispatch_entry["channel"],
            "status": dispatch_entry["status"],
            "paid": dispatch_entry["paid"],
            "creative": dispatch_entry["creative"],
            "creativeUrl": dispatch_entry["creativeUrl"],
            "pushedToStakeholders": True,
            "pushedToStakeholdersAt": now_iso,
            "stakeholderStatus": "Dispatched",
            "updatedAt": now_iso,
        })
        raw_steps = bw_entry.get("steps")
        steps: dict[str, Any] = raw_steps if isinstance(raw_steps, dict) else _build_empty_board_steps()
        for rk in target_roles:
            st_obj = dict(steps.get(rk) or {})
            st_obj.setdefault("role", rk)
            if not st_obj.get("status") or st_obj.get("status") == "locked":
                st_obj["status"] = "pending"
            st_obj["dispatched"] = True
            st_obj["dispatchedAt"] = now_iso
            steps[rk] = st_obj
        bw_entry["steps"] = steps

        ordered_bw = {cid: bw_entry}
        for k, v in merged_bw.items():
            if k != cid:
                ordered_bw[k] = v

        next_rec_app = {**cur_app, "boardWorkflow": ordered_bw, "stakeholderDispatches": ordered_dispatches}
        next_jdb_app = {**cur_jdb_app, "boardWorkflow": ordered_bw, "stakeholderDispatches": ordered_dispatches}

        batch_writes: list[tuple[str, object]] = [
            ("records/stakeholder_dispatches.json", ordered_dispatches),
            ("json_db/stakeholder_dispatches.json", ordered_dispatches),
            ("json_db/board_workflow.json", ordered_bw),
            ("records/app_state.json", next_rec_app),
            ("json_db/app_state.json", next_jdb_app),
        ]

        for rk in target_roles:
            sdoc = load_stakeholder(rk, force_refresh=False)
            cur_doc = copy.deepcopy(sdoc) if isinstance(sdoc, dict) else {}
            cur_jobs = dict(cur_doc.get("jobs") if isinstance(cur_doc.get("jobs"), dict) else {})
            cur_jobs.setdefault("role", rk)
            role_job_item = {
                "campaignId": cid,
                "id": cid,
                "jobCode": resolved_jc,
                "role": rk,
                "step": role_assignments[rk]["step"],
                "processLabel": role_assignments[rk]["processLabel"],
                "campaignName": dispatch_entry["campaignName"],
                "brandName": dispatch_entry["brandName"],
                "agencyName": dispatch_entry["agencyName"],
                "agencyId": dispatch_entry["agencyId"],
                "agencyCode": dispatch_entry["agencyCode"],
                "agencyStakeholderId": dispatch_entry["agencyStakeholderId"],
                "stakeholderId": role_assignments[rk].get("stakeholderId") or "",
                "stakeholderLinks": _stk_links_map,
                "qrBinding": _qr_bind,
                "identityMatch": _id_match,
                "location": dispatch_entry["location"],
                "channel": dispatch_entry["channel"],
                "creative": dispatch_entry["creative"],
                "creativeUrl": dispatch_entry["creativeUrl"],
                "assetIds": dispatch_entry["assetIds"],
                "start": dispatch_entry["start"],
                "end": dispatch_entry["end"],
                "status": "Dispatched",
                "campaignStatus": dispatch_entry["status"],
                "pushedAt": now_iso,
            }
            cur_jobs["incomingAgencyJobs"] = _upsert_campaign_job_list(
                cur_jobs.get("incomingAgencyJobs") if isinstance(cur_jobs.get("incomingAgencyJobs"), list) else [],
                role_job_item,
            )
            cur_doc["role"] = rk
            cur_doc["jobs"] = cur_jobs
            cur_doc["dispatchedCampaigns"] = _upsert_campaign_job_list(
                cur_doc.get("dispatchedCampaigns") if isinstance(cur_doc.get("dispatchedCampaigns"), list) else [],
                role_job_item,
            )
            cur_doc["updatedAt"] = now_iso
            batch_writes.append((f"records/stakeholders/{rk}.json", cur_doc))
            batch_writes.append((f"json_db/stakeholders/{rk}/jobs.json", cur_jobs))

        _parallel_write_json(batch_writes)
        _notify_peer_modules([
            "records/stakeholder_dispatches.json",
            "json_db/stakeholder_dispatches.json",
            "json_db/board_workflow.json",
            "records/app_state.json",
        ])

    try:
        append_workflow_event({
            "eventType": "CAMPAIGN_PUSHED_TO_STAKEHOLDERS",
            "campaignId": cid,
            "jobCode": resolved_jc,
            "brand": dispatch_entry["brandName"],
            "details": {
                "campaignName": dispatch_entry["campaignName"],
                "roles": target_roles,
                "pushedAt": now_iso,
            },
        })
    except Exception:
        pass

    with _LOCAL_STORE_LOCK:
        saved_locally = any(
            p in _LOCAL_PENDING_SYNC
            for p in (
                "records/stakeholder_dispatches.json",
                "json_db/stakeholder_dispatches.json",
                "records/workspace.json",
            )
        )

    return {
        "success": True,
        "persisted": True,
        "savedLocally": saved_locally,
        "cloudSyncPending": saved_locally,
        "campaign": final_camp,
        "dispatch": dispatch_entry,
        "boardWorkflowEntry": bw_entry,
        "rolesDispatched": target_roles,
        "creativeUrl": save_res.get("creativeUrl") or dispatch_entry["creativeUrl"],
    }


def load_board_signals(force_refresh: bool = False) -> dict:
    rec_sig = read_json_record("board_signals.json", default={}, force_refresh=force_refresh)
    jdb_sig = read_bucket_json("json_db/board_signals.json", default={}, force_refresh=force_refresh)
    rs = rec_sig if isinstance(rec_sig, dict) else {}
    js = jdb_sig if isinstance(jdb_sig, dict) else {}

    by_role = {}
    if isinstance(rs.get("byRole"), dict):
        by_role.update(rs["byRole"])
    if isinstance(js.get("byRole"), dict):
        by_role.update(js["byRole"])

    for r in VALID_ROLES:
        if r not in by_role:
            role_sig = read_bucket_json(f"json_db/stakeholders/{r}/signal.json", default=None, force_refresh=force_refresh)
            if isinstance(role_sig, dict) and (role_sig.get("space1Image") or role_sig.get("image")):
                by_role[r] = role_sig

    all_doc = rs.get("all") if isinstance(rs.get("all"), dict) and rs.get("all") else {}
    if not all_doc and by_role:
        all_doc = {
            "boardId": js.get("boardId") or "ST-BOARD-CH01",
            "lastUpdated": js.get("lastUpdated") or rs.get("updatedAt"),
            "byRole": by_role,
        }
    return {
        "all": all_doc,
        "byRole": by_role,
        "updatedAt": js.get("lastUpdated") or rs.get("updatedAt"),
    }


def save_board_signals(role: str | None, payload: dict | None, all_signals: dict | None) -> dict:
    with _LOCK:
        cur = load_board_signals(force_refresh=True)
        by_role = dict(cur.get("byRole") or {})
        updated_roles = set()
        if role and role != "all" and isinstance(payload, dict):
            by_role[role] = payload
            updated_roles.add(role)
        if isinstance(all_signals, dict):
            cur["all"] = all_signals
            if isinstance(all_signals.get("byRole"), dict):
                for rk in VALID_ROLES:
                    rp = all_signals["byRole"].get(rk)
                    if isinstance(rp, dict):
                        by_role[rk] = rp
                        updated_roles.add(rk)
        now_iso = datetime.now(timezone.utc).isoformat()
        rec_doc = {"all": cur.get("all") or {}, "byRole": by_role, "updatedAt": now_iso}
        jdb_doc = {
            "boardId": (cur.get("all") or {}).get("boardId") or "ST-BOARD-CH01",
            "lastUpdated": now_iso,
            "byRole": by_role,
        }
        write_json_record("board_signals.json", rec_doc)
        write_bucket_json("json_db/board_signals.json", jdb_doc)
        for rk in updated_roles:
            norm_rk = normalize_role(rk)
            if norm_rk and isinstance(by_role.get(rk), dict):
                write_bucket_json(f"json_db/stakeholders/{norm_rk}/signal.json", by_role[rk])
        return rec_doc


def load_app_state(force_refresh: bool = False) -> dict:
    rec_app = read_json_record("app_state.json", default={}, force_refresh=force_refresh)
    jdb_app = read_bucket_json("json_db/app_state.json", default={}, force_refresh=force_refresh)
    jdb_bw = read_bucket_json("json_db/board_workflow.json", default={}, force_refresh=force_refresh)
    jdb_creatives = read_bucket_json("json_db/brand_creatives.json", default={}, force_refresh=force_refresh)

    merged: dict = {}
    if isinstance(jdb_app, dict):
        merged.update(jdb_app)
    if isinstance(rec_app, dict):
        merged.update(rec_app)

    bw = merge_board_workflow_maps(
        jdb_bw if isinstance(jdb_bw, dict) else {},
        (jdb_app.get("boardWorkflow") if isinstance(jdb_app, dict) else {}),
    )
    if isinstance(rec_app, dict) and isinstance(rec_app.get("boardWorkflow"), dict):
        bw = merge_board_workflow_maps(bw, rec_app["boardWorkflow"])
    if bw:
        merged["boardWorkflow"] = bw

    if isinstance(jdb_creatives, dict) and jdb_creatives:
        cur_creatives = merged.get("brandCreativesMap") if isinstance(merged.get("brandCreativesMap"), dict) else {}
        merged["brandCreativesMap"] = {**jdb_creatives, **cur_creatives}

    return merged


def update_app_state_kv(items: dict) -> dict:
    with _LOCK:
        cur = load_app_state(force_refresh=True)
        for k, v in (items or {}).items():
            if not k:
                continue
            sk = str(k)
            if sk == "boardWorkflow" and isinstance(v, dict):
                merged_bw = merge_board_workflow_maps(cur.get("boardWorkflow"), v)
                cur["boardWorkflow"] = merged_bw
                write_bucket_json("json_db/board_workflow.json", merged_bw)
            elif sk == "brandCreativesMap" and isinstance(v, dict):
                merged_creatives = {**(cur.get("brandCreativesMap") if isinstance(cur.get("brandCreativesMap"), dict) else {}), **v}
                cur["brandCreativesMap"] = merged_creatives
                write_bucket_json("json_db/brand_creatives.json", merged_creatives)
            else:
                cur[sk] = v
        write_json_record("app_state.json", cur)
        write_bucket_json("json_db/app_state.json", cur)
        return cur


def save_campaign_creative_record(
    campaign_id: str,
    image_url: str,
    file_name: str,
    object_key: str = "",
    brand_name: str = "",
    campaign_name: str = "",
    job_code: str = "",
    is_supabase: bool = True,
    file_size: str = "",
) -> dict:
    """Atomically save a campaign's uploaded creative across Workspace, Campaigns, Board Workflow, Brand Creatives & Pipelines."""
    cid = (campaign_id or "").strip()
    if not cid:
        raise ValueError("campaign_id is required")
    now_iso = datetime.now(timezone.utc).isoformat()
    safe_file = (file_name or "Ad Creative").strip() or "Ad Creative"
    is_sb = is_supabase or is_supabase_url(image_url)

    with _LOCK:
        # 1. Update Workspace & Campaigns
        ws = load_workspace(force_refresh=True)
        camps = list(ws.get("campaigns") or [])
        matched = None
        for idx, c in enumerate(camps):
            if isinstance(c, dict) and str(c.get("id")) == cid:
                matched = {**c}
                camps[idx] = matched
                break

        resolved_brand = (brand_name or (matched.get("brand") if matched else "") or "").strip()
        resolved_cname = (campaign_name or (matched.get("name") if matched else "") or cid).strip()
        resolved_jc = (
            job_code
            or (matched.get("jobCode") if matched else "")
            or (f"JOB-{cid[4:]}" if cid.startswith("CMP-") else f"JOB-{cid}")
        ).strip()

        creative_patch = {
            "creative": safe_file,
            "creativeUrl": image_url,
            "creativeObjectKey": object_key or "",
            "creativeUploadedAt": now_iso,
            "creativeIsSupabase": is_sb,
        }
        if matched is not None:
            matched.update(creative_patch)
            if resolved_brand and not matched.get("brand"):
                matched["brand"] = resolved_brand
            if resolved_cname and not matched.get("name"):
                matched["name"] = resolved_cname
            if resolved_jc and not matched.get("jobCode"):
                matched["jobCode"] = resolved_jc
        elif campaign_name or brand_name:
            ag = ws.get("agency") if isinstance(ws.get("agency"), dict) else {}
            matched = {
                "id": cid,
                "jobCode": resolved_jc,
                "name": resolved_cname,
                "brand": resolved_brand,
                "location": "Chennai",
                "channel": "Billboard",
                "agencyName": ag.get("name") or "Kraft Media Solutions",
                "agencyCode": ag.get("code") or "AGY-4827-1936",
                "status": "Pending",
                "paid": False,
                "createdAt": now_iso,
                **creative_patch,
            }
            camps.insert(0, matched)

        ws["campaigns"] = camps
        ws["lastUpdated"] = now_iso
        write_json_record("workspace.json", ws)
        write_bucket_json("json_db/workspace.json", ws)
        write_bucket_json("json_db/campaigns.json", camps)

        # 2. Update Brand Creatives Map
        jdb_cr = read_bucket_json("json_db/brand_creatives.json", default={}, force_refresh=True)
        cr_map = dict(jdb_cr) if isinstance(jdb_cr, dict) else {}
        brand_creative_entry = {
            "campaignId": cid,
            "jobCode": resolved_jc,
            "brandName": resolved_brand,
            "campaignName": resolved_cname,
            "fileName": safe_file,
            "imageUrl": image_url,
            "supabaseUrl": image_url if is_sb else "",
            "objectKey": object_key or "",
            "isSupabase": is_sb,
            "uploadedAt": now_iso,
        }
        cr_map[f"id:{cid}"] = brand_creative_entry
        norm_b = re.sub(r"\s+", " ", resolved_brand.lower()).strip()
        if norm_b:
            cr_map[f"brand:{norm_b}"] = brand_creative_entry
        norm_c = re.sub(r"\s+", " ", resolved_cname.lower()).strip()
        if norm_c:
            cr_map[f"campaign:{norm_c}"] = brand_creative_entry
        write_bucket_json("json_db/brand_creatives.json", cr_map)

        # 3. Update Board Workflow (json_db/board_workflow.json + app_state mirror)
        cur_jbw = read_bucket_json("json_db/board_workflow.json", default={}, force_refresh=True)
        cur_app = load_app_state(force_refresh=True)
        bw_map = merge_board_workflow_maps(
            cur_jbw if isinstance(cur_jbw, dict) else {},
            cur_app.get("boardWorkflow") if isinstance(cur_app.get("boardWorkflow"), dict) else {},
        )
        bw_map = ensure_workflow_entries_for_campaigns(bw_map, camps, ws.get("agency"), brand_creatives_map=cr_map)
        raw_prev_bw = bw_map.get(cid)
        prev_bw: dict[str, Any] = raw_prev_bw if isinstance(raw_prev_bw, dict) else {}
        ag = ws.get("agency") if isinstance(ws.get("agency"), dict) else {}
        board_entry = {
            **prev_bw,
            "campaignId": cid,
            "jobCode": resolved_jc,
            "campaignName": resolved_cname,
            "brandName": resolved_brand or prev_bw.get("brandName") or "",
            "location": prev_bw.get("location") or (matched.get("location") if matched else "") or "Chennai",
            "agencyName": prev_bw.get("agencyName") or ag.get("name") or "Kraft Media Solutions",
            "agencyCode": prev_bw.get("agencyCode") or ag.get("code") or "AGY-4827-1936",
            "creative": safe_file,
            "creativeName": safe_file,
            "creativeUrl": image_url,
            "brandCreativeUrl": image_url,
            "creativeObjectKey": object_key or "",
            "creativeUploadedAt": now_iso,
            "creativeIsSupabase": is_sb,
            "steps": prev_bw.get("steps") or _build_empty_board_steps(),
            "createdAt": prev_bw.get("createdAt") or now_iso,
            "updatedAt": now_iso,
        }
        bw_map[cid] = board_entry
        write_bucket_json("json_db/board_workflow.json", bw_map)

        merged_app = {
            **(cur_app if isinstance(cur_app, dict) else {}),
            "boardWorkflow": bw_map,
            "brandCreativesMap": {
                **(cur_app.get("brandCreativesMap") if isinstance(cur_app, dict) and isinstance(cur_app.get("brandCreativesMap"), dict) else {}),
                **cr_map,
            },
            "brandCreativeUrl": image_url,
        }
        write_json_record("app_state.json", merged_app)
        write_bucket_json("json_db/app_state.json", merged_app)

        # 4. Update Pipeline for this campaignId
        pipelines = load_pipelines(force_refresh=True)
        raw_prev_pipe = pipelines.get(cid)
        prev_pipe: dict[str, Any] = raw_prev_pipe if isinstance(raw_prev_pipe, dict) else {}
        raw_prev_cr = prev_pipe.get("creative")
        prev_cr: dict[str, Any] = raw_prev_cr if isinstance(raw_prev_cr, dict) else {}
        next_pipe = {
            **prev_pipe,
            "campaignId": cid,
            "jobCode": resolved_jc,
            "brand": resolved_brand or prev_pipe.get("brand") or "",
            "campaignName": resolved_cname,
            "creative": {
                **prev_cr,
                "fileName": safe_file,
                "imageUrl": image_url,
                "supabaseUrl": image_url if is_sb else prev_cr.get("supabaseUrl", ""),
                "objectKey": object_key or "",
                "isSupabase": is_sb,
                "uploadedAt": now_iso,
                "boardId": prev_cr.get("boardId") or "ST-BOARD-CH01",
                **({"fileSize": file_size} if file_size else {}),
            },
            "lastUpdated": now_iso,
        }
        pipelines[cid] = next_pipe
        write_json_record("pipelines.json", pipelines)
        write_bucket_json("json_db/pipelines.json", pipelines)

        # 5. Append Workflow Event
        try:
            append_workflow_event({
                "eventType": "BRAND_CREATIVE_UPLOADED",
                "campaignId": cid,
                "jobCode": resolved_jc,
                "brand": resolved_brand,
                "details": {
                    "campaignName": resolved_cname,
                    "fileName": safe_file,
                    "imageUrl": image_url,
                    "objectKey": object_key or "",
                    "isSupabase": is_sb,
                },
            })
        except Exception:
            pass

        return {
            "campaignId": cid,
            "jobCode": resolved_jc,
            "fileName": safe_file,
            "imageUrl": image_url,
            "objectKey": object_key or "",
            "isSupabase": is_sb,
            "uploadedAt": now_iso,
            "boardWorkflowEntry": board_entry,
            "brandCreativeEntry": brand_creative_entry,
        }


def resolve_campaign_creative_url(
    campaign_id: str = "",
    brand_name: str = "",
    campaign_name: str = "",
) -> str:
    """Resolve the uploaded brand/campaign creative URL from Workspace, Brand Creatives, Board Workflow, Bucket & Pipelines."""
    cid = (campaign_id or "").strip()
    nb = re.sub(r"\s+", " ", (brand_name or "").strip().lower())
    nc = re.sub(r"\s+", " ", (campaign_name or "").strip().lower())
    candidates: list[str] = []

    try:
        ws = load_workspace(force_refresh=False)
        camps = ws.get("campaigns") or []
    except Exception:
        camps = []

    try:
        cr_map = read_bucket_json("json_db/brand_creatives.json", default={}, force_refresh=False)
        if not isinstance(cr_map, dict):
            cr_map = {}
    except Exception:
        cr_map = {}

    try:
        bw_map = read_bucket_json("json_db/board_workflow.json", default={}, force_refresh=False)
        if not isinstance(bw_map, dict):
            bw_map = {}
    except Exception:
        bw_map = {}

    # 1. Exact campaignId match in workspace.campaigns (from Create Campaign or Brand Review)
    if cid:
        for c in camps:
            if isinstance(c, dict) and str(c.get("id")) == cid and _is_real_creative_url(c.get("creativeUrl")):
                candidates.append(c["creativeUrl"])
        # 2. json_db/brand_creatives.json['id:<cid>']
        ce = cr_map.get(f"id:{cid}")
        if isinstance(ce, dict):
            for _u in (ce.get("supabaseUrl"), ce.get("imageUrl")):
                if isinstance(_u, str) and _u:
                    candidates.append(_u)
        # 3. json_db/board_workflow.json[cid]
        be = bw_map.get(cid)
        if isinstance(be, dict):
            for _u in (be.get("creativeUrl"), be.get("brandCreativeUrl")):
                if isinstance(_u, str) and _u:
                    candidates.append(_u)
        # 4. compact_bucket_index()['byCampaignCreative'][cid]
        try:
            bidx = compact_bucket_index(force_refresh=False)
            bc_url = (bidx.get("byCampaignCreative") or {}).get(cid)
            if isinstance(bc_url, str) and _is_real_creative_url(bc_url):
                candidates.append(bc_url)
        except Exception:
            pass

    win = _pick_winning_creative_url(*candidates)
    if win:
        return win

    # 5. Matching brand_name or campaign_name in workspace.campaigns & brand_creatives.json
    fallback_candidates: list[str] = []
    if nb or nc:
        for c in camps:
            if not isinstance(c, dict) or not _is_real_creative_url(c.get("creativeUrl")):
                continue
            cb = re.sub(r"\s+", " ", str(c.get("brand") or "").strip().lower())
            cn = re.sub(r"\s+", " ", str(c.get("name") or "").strip().lower())
            if (nb and cb == nb) or (nc and cn == nc):
                fallback_candidates.append(c["creativeUrl"])
        if nb and isinstance(cr_map.get(f"brand:{nb}"), dict):
            fallback_candidates.extend([cr_map[f"brand:{nb}"].get("supabaseUrl"), cr_map[f"brand:{nb}"].get("imageUrl")])
        if nc and isinstance(cr_map.get(f"campaign:{nc}"), dict):
            fallback_candidates.extend([cr_map[f"campaign:{nc}"].get("supabaseUrl"), cr_map[f"campaign:{nc}"].get("imageUrl")])

    win_fb = _pick_winning_creative_url(*fallback_candidates)
    if win_fb:
        return win_fb

    # 6. load_pipelines()[cid]['creative']['imageUrl']
    if cid:
        try:
            pipes = load_pipelines(force_refresh=False)
            p_cr = (pipes.get(cid) or {}).get("creative") or {}
            p_url = _pick_winning_creative_url(p_cr.get("supabaseUrl"), p_cr.get("imageUrl"))
            if p_url:
                return p_url
        except Exception:
            pass

    return ""


def _recompute_ibox_summary(feed: dict) -> dict:
    out = copy.deepcopy(feed) if isinstance(feed, dict) else {}
    days_raw = out.get("days") if isinstance(out.get("days"), dict) else {}
    norm_days = {}
    for dk, dv in days_raw.items():
        if not isinstance(dv, dict):
            continue
        try:
            d_num = int(dv.get("day") or dk)
        except Exception:
            continue
        d_str = str(d_num)
        slots = dict(dv.get("slots") if isinstance(dv.get("slots"), dict) else {})
        d_clean = {
            "day": d_num,
            "iboxMorning": dv.get("iboxMorning") or slots.get("1") or "",
            "iboxEvening": dv.get("iboxEvening") or slots.get("2") or "",
            "proofRunnerMorning": dv.get("proofRunnerMorning") or slots.get("3") or "",
            "proofRunnerEvening": dv.get("proofRunnerEvening") or slots.get("4") or "",
            "slots": {
                "1": slots.get("1") or dv.get("iboxMorning") or "",
                "2": slots.get("2") or dv.get("iboxEvening") or "",
                "3": slots.get("3") or dv.get("proofRunnerMorning") or "",
                "4": slots.get("4") or dv.get("proofRunnerEvening") or "",
            },
            "updatedAt": dv.get("updatedAt") or out.get("updatedAt") or "",
        }
        norm_days[d_str] = d_clean

    out["days"] = norm_days
    out["totalDaysWithProofs"] = len(norm_days)
    if "1" in norm_days:
        out["day01"] = norm_days["1"]
    if norm_days:
        latest_num = max(int(k) for k in norm_days.keys())
        latest_day = norm_days[str(latest_num)]
        day1_or_latest = norm_days.get("1") or latest_day
        out["latestDay"] = latest_num
        out["latest"] = latest_day
        for sk in ("iboxMorning", "iboxEvening", "proofRunnerMorning", "proofRunnerEvening"):
            out[sk] = latest_day.get(sk) or day1_or_latest.get(sk) or out.get(sk) or ""
    else:
        out["latestDay"] = 0
        out["latest"] = {}
    return out


def load_ibox_feeds(force_refresh: bool = False) -> dict:
    rec_ib = read_json_record("ibox_feeds.json", default={}, force_refresh=force_refresh)
    jdb_ib = read_bucket_json("json_db/ibox_feeds.json", default={}, force_refresh=force_refresh)
    feeds: dict[str, dict[str, Any]] = {}
    for src in (rec_ib, jdb_ib):
        if not isinstance(src, dict):
            continue
        for cid, entry in src.items():
            if not cid or not isinstance(entry, dict):
                continue
            raw_prev = feeds.get(cid)
            prev: dict[str, Any] = raw_prev if isinstance(raw_prev, dict) else {}
            raw_prev_days = prev.get("days")
            prev_days: dict[str, Any] = raw_prev_days if isinstance(raw_prev_days, dict) else {}
            raw_in_days = entry.get("days")
            in_days: dict[str, Any] = raw_in_days if isinstance(raw_in_days, dict) else {}
            merged_days: dict[str, Any] = copy.deepcopy(prev_days)
            for dk, dv in in_days.items():
                if not isinstance(dv, dict):
                    continue
                raw_pd = merged_days.get(dk)
                pd: dict[str, Any] = raw_pd if isinstance(raw_pd, dict) else {}
                raw_ps = pd.get("slots")
                ps: dict[str, Any] = raw_ps if isinstance(raw_ps, dict) else {}
                raw_ins = dv.get("slots")
                ins: dict[str, Any] = raw_ins if isinstance(raw_ins, dict) else {}
                merged_days[dk] = {
                    **pd,
                    **dv,
                    "slots": {**ps, **ins},
                }
            feeds[cid] = _recompute_ibox_summary({**prev, **entry, "campaignId": cid, "days": merged_days})

    # Backfill missing campaign dailyProofs from pipelines if not yet in ibox_feeds.json
    try:
        pipelines = load_pipelines(force_refresh=False)
        for cid, pipe in (pipelines or {}).items():
            if not cid or not isinstance(pipe, dict):
                continue
            dp = pipe.get("dailyProofs")
            if not isinstance(dp, dict):
                continue
            raw_cur_entry = feeds.get(cid)
            cur_entry: dict[str, Any] = raw_cur_entry if isinstance(raw_cur_entry, dict) else {"campaignId": cid, "days": {}}
            raw_cur_days = cur_entry.get("days")
            cur_days: dict[str, Any] = dict(raw_cur_days) if isinstance(raw_cur_days, dict) else {}
            added = False
            for dp_key, dp_val in dp.items():
                if not isinstance(dp_val, dict):
                    continue
                d_str = ""
                if dp_key == f"camp:{cid}":
                    d_str = "1"
                elif dp_key.startswith(f"camp:{cid}:d"):
                    d_str = dp_key.split(":d", 1)[1]
                elif str(dp_key).isdigit() and cid == "CMP-004":
                    d_str = str(int(dp_key))
                if not d_str or not d_str.isdigit():
                    continue
                existing_day = cur_days.get(d_str) or {"day": int(d_str), "slots": {}}
                slots = dict(existing_day.get("slots") or {})
                for sn, sk in DAILY_SLOT_KEYS.items():
                    u = dp_val.get(sk)
                    if _is_real_creative_url(u) and not existing_day.get(sk):
                        existing_day[sk] = u
                        slots[str(sn)] = u
                        added = True
                if added:
                    existing_day["slots"] = slots
                    existing_day["updatedAt"] = dp_val.get("updatedAt") or existing_day.get("updatedAt") or ""
                    cur_days[d_str] = existing_day
            if added or (cid in feeds):
                cur_entry.setdefault("jobCode", pipe.get("jobCode") or f"JOB-{cid}")
                cur_entry.setdefault("brandName", pipe.get("brand") or "")
                cur_entry.setdefault("campaignName", pipe.get("campaignName") or cid)
                cur_entry["days"] = cur_days
                feeds[cid] = _recompute_ibox_summary(cur_entry)
    except Exception:
        pass
    return feeds


def save_campaign_daily_proof(
    campaign_id: str,
    day: int,
    slot_key: str,
    image_url: str,
    slot: int | None = None,
    object_key: str = "",
    job_code: str = "",
    brand_name: str = "",
    campaign_name: str = "",
    asset_code: str = "",
    location: str = "",
    is_supabase: bool = True,
) -> dict:
    """Persist day-by-day 4-angle campaign verification image across Supabase iBox, Board Workflow, Pipelines & Workspace."""
    cid = (campaign_id or "").strip() or "CMP-004"
    try:
        day_num = max(1, day or 1)
    except Exception:
        day_num = 1
    day_str = str(day_num)
    slot_num, resolved_slot_key = _normalize_daily_slot(slot=slot, slot_key=slot_key)
    now_iso = datetime.now(timezone.utc).isoformat()
    is_sb = is_supabase or is_supabase_url(image_url)

    with _LOCK:
        # 1. Load workspace for campaign metadata
        ws = load_workspace(force_refresh=True)
        camps = list(ws.get("campaigns") or [])
        matched = None
        for c in camps:
            if isinstance(c, dict) and str(c.get("id")) == cid:
                matched = c
                break

        resolved_brand = (brand_name or (matched.get("brand") if matched else "") or "").strip()
        resolved_cname = (campaign_name or (matched.get("name") if matched else "") or cid).strip()
        resolved_jc = (
            job_code
            or (matched.get("jobCode") if matched else "")
            or (f"JOB-{cid[4:]}" if cid.startswith("CMP-") else f"JOB-{cid}")
        ).strip()
        resolved_asset = (
            asset_code
            or ((matched.get("assetIds") or [None])[0] if matched else None)
            or "CH17-02-001"
        )
        resolved_loc = (location or (matched.get("location") if matched else "") or "Chennai").strip()

        # 2. Update dedicated iBox Feeds (json_db/ibox_feeds.json & records/ibox_feeds.json)
        feeds = load_ibox_feeds(force_refresh=True)
        raw_prev_feed = feeds.get(cid)
        prev_feed: dict[str, Any] = raw_prev_feed if isinstance(raw_prev_feed, dict) else {}
        raw_feed_days = prev_feed.get("days")
        days_map: dict[str, Any] = copy.deepcopy(raw_feed_days) if isinstance(raw_feed_days, dict) else {}
        raw_prev_day = days_map.get(day_str)
        prev_day: dict[str, Any] = raw_prev_day if isinstance(raw_prev_day, dict) else {"day": day_num, "slots": {}}
        raw_day_slots = prev_day.get("slots")
        day_slots: dict[str, Any] = dict(raw_day_slots) if isinstance(raw_day_slots, dict) else {}
        day_slots[str(slot_num)] = image_url
        updated_day: dict[str, Any] = {
            **prev_day,
            "day": day_num,
            resolved_slot_key: image_url,
            "slots": day_slots,
            "isSupabase": is_sb,
            "updatedAt": now_iso,
        }
        if object_key:
            raw_obj_keys = prev_day.get("objectKeys")
            obj_keys: dict[str, Any] = dict(raw_obj_keys) if isinstance(raw_obj_keys, dict) else {}
            obj_keys[resolved_slot_key] = object_key
            updated_day["objectKeys"] = obj_keys
        days_map[day_str] = updated_day

        ibox_entry = _recompute_ibox_summary({
            **prev_feed,
            "campaignId": cid,
            "jobCode": resolved_jc,
            "brandName": resolved_brand,
            "campaignName": resolved_cname,
            "assetCode": resolved_asset,
            "location": resolved_loc,
            "days": days_map,
            "updatedAt": now_iso,
        })
        feeds[cid] = ibox_entry
        write_json_record("ibox_feeds.json", feeds)
        write_bucket_json("json_db/ibox_feeds.json", feeds)

        # 3. Update Pipelines (records/pipelines.json & json_db/pipelines.json)
        pipelines = load_pipelines(force_refresh=True)
        raw_prev_pipe = pipelines.get(cid)
        prev_pipe: dict[str, Any] = raw_prev_pipe if isinstance(raw_prev_pipe, dict) else {}
        raw_prev_dp = prev_pipe.get("dailyProofs")
        prev_dp: dict[str, Any] = copy.deepcopy(raw_prev_dp) if isinstance(raw_prev_dp, dict) else {}
        per_day_key = f"camp:{cid}:d{day_num}"
        raw_per_day = prev_dp.get(per_day_key)
        per_day_dict: dict[str, Any] = raw_per_day if isinstance(raw_per_day, dict) else {}
        day_pipe_obj = {
            **per_day_dict,
            resolved_slot_key: image_url,
            "updatedAt": now_iso,
        }
        prev_dp[per_day_key] = day_pipe_obj
        prev_dp[day_str] = day_pipe_obj
        master_key = f"camp:{cid}"
        raw_master = prev_dp.get(master_key)
        if day_num == 1 or not isinstance(raw_master, dict):
            master_dict: dict[str, Any] = raw_master if isinstance(raw_master, dict) else {}
            prev_dp[master_key] = {
                **master_dict,
                resolved_slot_key: image_url,
                "updatedAt": now_iso,
            }
        raw_prev_stages = prev_pipe.get("stages")
        prev_stages: dict[str, Any] = copy.deepcopy(raw_prev_stages) if isinstance(raw_prev_stages, dict) else {}
        if resolved_slot_key == "iboxMorning":
            raw_comp = prev_stages.get("completed")
            comp_st: dict[str, Any] = dict(raw_comp) if isinstance(raw_comp, dict) else {}
            comp_st["reached"] = True
            comp_st["finalBillboardPhoto"] = image_url
            comp_st["note"] = f"Completed proof saved from Day {day_num:02d} Morning Daylight View"
            prev_stages["completed"] = comp_st

        pipelines[cid] = {
            **prev_pipe,
            "campaignId": cid,
            "jobCode": resolved_jc,
            "brand": resolved_brand or prev_pipe.get("brand") or "",
            "campaignName": resolved_cname,
            "dailyProofs": prev_dp,
            "stages": prev_stages,
            "lastUpdated": now_iso,
        }
        write_json_record("pipelines.json", pipelines)
        write_bucket_json("json_db/pipelines.json", pipelines)

        # 4. Update Board Workflow & App State (json_db/board_workflow.json & app_state.json)
        cur_jbw = read_bucket_json("json_db/board_workflow.json", default={}, force_refresh=True)
        cur_app = load_app_state(force_refresh=True)
        jdb_cr = read_bucket_json("json_db/brand_creatives.json", default={}, force_refresh=True)
        bw_map = merge_board_workflow_maps(
            cur_jbw if isinstance(cur_jbw, dict) else {},
            cur_app.get("boardWorkflow") if isinstance(cur_app.get("boardWorkflow"), dict) else {},
        )
        bw_map = ensure_workflow_entries_for_campaigns(
            bw_map,
            camps,
            ws.get("agency"),
            brand_creatives_map=jdb_cr if isinstance(jdb_cr, dict) else {},
            ibox_feeds_map=feeds,
        )
        raw_prev_bw = bw_map.get(cid)
        prev_bw: dict[str, Any] = raw_prev_bw if isinstance(raw_prev_bw, dict) else {}
        ag = ws.get("agency") if isinstance(ws.get("agency"), dict) else {}
        board_entry = {
            **prev_bw,
            "campaignId": cid,
            "jobCode": resolved_jc,
            "campaignName": resolved_cname,
            "brandName": resolved_brand or prev_bw.get("brandName") or "",
            "location": resolved_loc,
            "agencyName": prev_bw.get("agencyName") or ag.get("name") or "Kraft Media Solutions",
            "agencyCode": prev_bw.get("agencyCode") or ag.get("code") or "AGY-4827-1936",
            "steps": prev_bw.get("steps") or _build_empty_board_steps(),
            "ibox": ibox_entry,
            "dailyProofs": days_map,
            "createdAt": prev_bw.get("createdAt") or now_iso,
            "updatedAt": now_iso,
        }
        bw_map[cid] = board_entry
        write_bucket_json("json_db/board_workflow.json", bw_map)

        merged_app = {
            **(cur_app if isinstance(cur_app, dict) else {}),
            "boardWorkflow": bw_map,
            "iboxFeeds": feeds,
        }
        write_json_record("app_state.json", merged_app)
        write_bucket_json("json_db/app_state.json", merged_app)

        # 5. Mirror compact iBox status onto matching campaign in Workspace / Campaigns
        if matched is not None:
            compact_ibox = {
                "latestDay": ibox_entry.get("latestDay", day_num),
                "totalDaysWithProofs": ibox_entry.get("totalDaysWithProofs", 1),
                "iboxMorning": ibox_entry.get("iboxMorning", ""),
                "iboxEvening": ibox_entry.get("iboxEvening", ""),
                "proofRunnerMorning": ibox_entry.get("proofRunnerMorning", ""),
                "proofRunnerEvening": ibox_entry.get("proofRunnerEvening", ""),
                "updatedAt": now_iso,
            }
            for idx, c in enumerate(camps):
                if isinstance(c, dict) and str(c.get("id")) == cid:
                    camps[idx] = {**c, "ibox": compact_ibox}
                    break
            ws["campaigns"] = camps
            ws["lastUpdated"] = now_iso
            write_json_record("workspace.json", ws)
            write_bucket_json("json_db/workspace.json", ws)
            write_bucket_json("json_db/campaigns.json", camps)

        # 6. Append Workflow Event
        try:
            append_workflow_event({
                "eventType": "DAILY_IBOX_PROOF_SAVED",
                "campaignId": cid,
                "jobCode": resolved_jc,
                "brand": resolved_brand,
                "details": {
                    "campaignName": resolved_cname,
                    "day": day_num,
                    "slot": slot_num,
                    "slotKey": resolved_slot_key,
                    "imageUrl": image_url,
                    "objectKey": object_key or "",
                    "isSupabase": is_sb,
                },
            })
        except Exception:
            pass

        return {
            "campaignId": cid,
            "jobCode": resolved_jc,
            "day": day_num,
            "slot": slot_num,
            "slotKey": resolved_slot_key,
            "imageUrl": image_url,
            "objectKey": object_key or "",
            "isSupabase": is_sb,
            "updatedAt": now_iso,
            "ibox": ibox_entry,
            "boardWorkflowEntry": board_entry,
        }


def load_proofs(force_refresh: bool = False) -> list:
    rec_rows = read_json_record("stakeholder_proofs.json", default=[], force_refresh=force_refresh)
    jdb_rows = read_bucket_json("json_db/stakeholder_proofs.json", default=[], force_refresh=force_refresh)
    rec_list = rec_rows if isinstance(rec_rows, list) else []
    jdb_list = jdb_rows if isinstance(jdb_rows, list) else []
    combined = []
    seen = set()
    for p in rec_list + jdb_list:
        if not isinstance(p, dict):
            continue
        sig = (str(p.get("role") or ""), str(p.get("slot") or ""), str(p.get("jobCode") or ""), str(p.get("imageUrl") or ""))
        if sig in seen:
            continue
        seen.add(sig)
        combined.append(p)
    combined.sort(key=lambda p: str(p.get("createdAt") or ""), reverse=True)
    return combined[:500]


def append_proof(doc: dict) -> str:
    with _LOCK:
        jdb_proofs = read_bucket_json("json_db/stakeholder_proofs.json", default=[], force_refresh=True)
        if not isinstance(jdb_proofs, list):
            jdb_proofs = []
        rec_proofs = read_json_record("stakeholder_proofs.json", default=[], force_refresh=True)
        if not isinstance(rec_proofs, list):
            rec_proofs = []

        new_id = f"prf_{int(time.time() * 1000)}_{len(jdb_proofs) + 1}"
        item = {k: v for k, v in (doc or {}).items() if k != "_id"}
        item["id"] = new_id
        img_url = item.get("imageUrl") or ""
        is_sb = bool(item.get("isSupabase") or item.get("isR2") or is_supabase_url(img_url))
        item["isSupabase"] = is_sb
        item["isR2"] = is_sb
        if is_sb and img_url:
            item["supabaseUrl"] = img_url
            item["r2Url"] = img_url
        item["createdAt"] = datetime.now(timezone.utc).isoformat()

        jdb_proofs.insert(0, item)
        rec_proofs.insert(0, item)
        write_bucket_json("json_db/stakeholder_proofs.json", jdb_proofs[:500])
        write_json_record("stakeholder_proofs.json", rec_proofs[:500])

        norm_role = normalize_role(item.get("role") or "")
        if norm_role:
            role_proofs = read_bucket_json(f"json_db/stakeholders/{norm_role}/proofs.json", default=[], force_refresh=True)
            if not isinstance(role_proofs, list):
                role_proofs = []
            role_proofs.insert(0, item)
            write_bucket_json(f"json_db/stakeholders/{norm_role}/proofs.json", role_proofs[:200])
        return new_id


def build_proof_indexes(proofs: list) -> tuple[dict, dict]:
    supabase_proofs: dict = {}
    board_proofs: dict = {}
    sorted_rows = sorted(
        [p for p in (proofs or []) if isinstance(p, dict) and p.get("imageUrl")],
        key=lambda p: (bool(p.get("isSupabase") or is_supabase_url(p.get("imageUrl"))), p.get("createdAt") or ""),
        reverse=True,
    )
    for p in sorted_rows[:250]:
        raw_role = p.get("role") or ""
        norm_role = normalize_role(raw_role) or raw_role.strip().lower()
        slot_val = p.get("slot")
        if not norm_role or slot_val not in (1, 2, "1", "2"):
            continue
        slot_k = str(slot_val)
        pr_job_code = p.get("jobCode") or ""
        pr_url = p.get("imageUrl") or ""

        if bool(p.get("isSupabase") or is_supabase_url(pr_url)):
            sb_bucket = supabase_proofs.setdefault(norm_role, {"byJobCode": {}, "latest": {}})
            if slot_k not in sb_bucket["latest"]:
                sb_bucket["latest"][slot_k] = pr_url
            if pr_job_code:
                jc_sb = sb_bucket["byJobCode"].setdefault(pr_job_code, {})
                if slot_k not in jc_sb:
                    jc_sb[slot_k] = pr_url

        bp_bucket = board_proofs.setdefault(norm_role, {"byJobCode": {}, "byCampaignId": {}, "latest": {}})
        if slot_k not in bp_bucket["latest"]:
            bp_bucket["latest"][slot_k] = pr_url
        if pr_job_code:
            jc_bp = bp_bucket["byJobCode"].setdefault(pr_job_code, {})
            if slot_k not in jc_bp:
                jc_bp[slot_k] = pr_url
        cid = p.get("campaignId") or ""
        if not cid:
            m_url = re.search(r"/(CMP-[A-Za-z0-9_-]+)", pr_url)
            if m_url:
                cid = m_url.group(1)
            elif pr_job_code:
                if str(pr_job_code).upper().startswith("CMP-"):
                    cid = pr_job_code
                else:
                    m_jc = re.match(r"^JOB-(?:(?:PRN|FAB|LOG|INS|PRF)-)?(\d+)$", str(pr_job_code).strip(), re.IGNORECASE)
                    if m_jc:
                        cid = f"CMP-{m_jc.group(1)}"
        if cid:
            c_map = bp_bucket["byCampaignId"].setdefault(cid, {})
            if slot_k not in c_map:
                c_map[slot_k] = pr_url

    return supabase_proofs, board_proofs


def load_workflow_events(force_refresh: bool = False) -> list:
    rec_rows = read_json_record("workflow_events.json", default=[], force_refresh=force_refresh)
    jdb_rows = read_bucket_json("json_db/workflow_events.json", default=[], force_refresh=force_refresh)
    rec_list = rec_rows if isinstance(rec_rows, list) else []
    jdb_list = jdb_rows if isinstance(jdb_rows, list) else []
    rows = list(rec_list)
    seen_ids = {str(e.get("id")) for e in rows if isinstance(e, dict) and e.get("id")}
    for e in jdb_list:
        if isinstance(e, dict) and str(e.get("id") or "") not in seen_ids:
            rows.append(e)
    rows.sort(key=lambda e: str(e.get("createdAt") or ""), reverse=True)
    return rows[:500]


def append_workflow_event(doc: dict) -> str:
    with _LOCK:
        events = load_workflow_events(force_refresh=True)
        new_id = f"evt_{int(time.time() * 1000)}_{len(events) + 1}"
        item = {
            "id": new_id,
            "eventType": (doc or {}).get("eventType") or (doc or {}).get("type"),
            "role": (doc or {}).get("role"),
            "campaignId": (doc or {}).get("campaignId"),
            "jobCode": (doc or {}).get("jobCode"),
            "brand": (doc or {}).get("brand"),
            "details": (doc or {}).get("details") if isinstance((doc or {}).get("details"), dict) else (doc or {}),
            "createdAt": datetime.now(timezone.utc).isoformat(),
        }
        events.insert(0, item)
        trimmed = events[:500]
        write_json_record("workflow_events.json", trimmed)
        write_bucket_json("json_db/workflow_events.json", trimmed)
        return new_id


def sync_all_state(payload: dict | None = None) -> dict:
    """Persist & merge all Main Site state collections into both json_db/ and records/."""
    body = payload if isinstance(payload, dict) else {}
    counts: dict = {}
    with _LOCK:
        if isinstance(body.get("workspace"), dict) and body["workspace"]:
            ws, ws_counts = save_workspace_payload(body["workspace"])
            counts["workspace"] = ws_counts
        else:
            ws = load_workspace(force_refresh=True)
            ws, ws_counts = save_workspace_payload(ws)
            counts["workspace"] = ws_counts

        if isinstance(body.get("pipeline"), dict) and body["pipeline"].get("campaignId"):
            save_pipeline_doc(body["pipeline"]["campaignId"], body["pipeline"])
            counts["pipeline"] = body["pipeline"]["campaignId"]

        app_updates = body.get("appState") if isinstance(body.get("appState"), dict) else {}
        if isinstance(body.get("boardWorkflow"), dict):
            app_updates["boardWorkflow"] = body["boardWorkflow"]
        if isinstance(body.get("brandCreativesMap"), dict):
            app_updates["brandCreativesMap"] = body["brandCreativesMap"]
        if app_updates:
            updated_app = update_app_state_kv(app_updates)
            counts["appStateKeys"] = len(updated_app)

        if isinstance(body.get("boardSignals"), dict):
            bs = body["boardSignals"]
            save_board_signals(bs.get("role") or "all", bs.get("payload"), bs.get("allSignals") or bs.get("all"))
            counts["boardSignals"] = True

        st_in = body.get("stakeholders") if isinstance(body.get("stakeholders"), dict) else {}
        saved_roles = []
        for r, sdata in st_in.items():
            norm_r = normalize_role(r)
            if norm_r and isinstance(sdata, dict):
                save_stakeholder(norm_r, sdata)
                saved_roles.append(norm_r)
        if saved_roles:
            counts["stakeholders"] = saved_roles

        final_app = load_app_state(force_refresh=True)
        bw_count = len(final_app.get("boardWorkflow") or {})
        return {"counts": counts, "boardWorkflowCount": bw_count, "campaignsCount": len(ws.get("campaigns") or [])}


def _prefetch_state_documents(include_events: bool = False) -> None:
    """Warm _DOC_CACHE for all workspace/state JSON paths in one flat keep-alive pool pass."""
    try:
        db_enabled(force_check=False)
        spec: dict[str, tuple[str, object]] = {
            "rec_ws": ("records/workspace.json", {}),
            "jdb_ws": ("json_db/workspace.json", {}),
            "jdb_cmps": ("json_db/campaigns.json", []),
            "jdb_bw": ("json_db/board_workflow.json", {}),
            "rec_p": ("records/pipelines.json", {}),
            "jdb_p": ("json_db/pipelines.json", {}),
            "rec_app": ("records/app_state.json", {}),
            "jdb_app": ("json_db/app_state.json", {}),
            "jdb_cr": ("json_db/brand_creatives.json", {}),
            "rec_sig": ("records/board_signals.json", {}),
            "jdb_sig": ("json_db/board_signals.json", {}),
            "rec_pr": ("records/stakeholder_proofs.json", []),
            "jdb_pr": ("json_db/stakeholder_proofs.json", []),
            "rec_ib": ("records/ibox_feeds.json", {}),
            "jdb_ib": ("json_db/ibox_feeds.json", {}),
            "rec_disp": ("records/stakeholder_dispatches.json", {}),
            "jdb_disp": ("json_db/stakeholder_dispatches.json", {}),
        }
        for r in VALID_ROLES:
            spec[f"st_rec_{r}"] = (f"records/stakeholders/{r}.json", {})
            spec[f"st_jobs_{r}"] = (f"json_db/stakeholders/{r}/jobs.json", {})
            spec[f"st_prof_{r}"] = (f"json_db/stakeholders/{r}/profile.json", {})
            spec[f"st_sig_{r}"] = (f"json_db/stakeholders/{r}/signal.json", None)
        if include_events:
            spec["rec_ev"] = ("records/workflow_events.json", [])
            spec["jdb_ev"] = ("json_db/workflow_events.json", [])
        _parallel_read_json(spec, force_refresh=False)
    except Exception:
        pass


def load_full_db_state(campaign_id: str = "CMP-004") -> dict:
    _prefetch_state_documents(include_events=False)
    ws = load_workspace(force_refresh=False)
    pipelines = load_pipelines(force_refresh=False)
    app_state = load_app_state(force_refresh=False)
    board_sigs = load_board_signals(force_refresh=False)
    proofs = load_proofs(force_refresh=False)
    ibox_feeds = load_ibox_feeds(force_refresh=False)
    dispatches = load_stakeholder_dispatches(force_refresh=False)
    supabase_bucket = compact_bucket_index(force_refresh=False)
    role_docs = {r: load_stakeholder(r, force_refresh=False) for r in VALID_ROLES}

    st_profiles = {}
    st_jobs = {}
    for r, sdoc in role_docs.items():
        if isinstance(sdoc.get("profile"), dict) and sdoc["profile"]:
            st_profiles[r] = sdoc["profile"]
        if isinstance(sdoc.get("jobs"), dict) and sdoc["jobs"]:
            st_jobs[r] = sdoc["jobs"]

    if "cart" in app_state and isinstance(app_state.get("cart"), dict):
        ws.setdefault("cart", app_state["cart"])

    has_workspace = bool(
        ws.get("agency")
        or ws.get("brands")
        or ws.get("campaigns")
        or ws.get("partners")
        or ws.get("assets")
        or ws.get("orders")
    )
    supabase_proofs, board_proofs = build_proof_indexes(proofs)
    agency_accounts = _load_agency_accounts(force_refresh=False)
    stakeholder_users = _load_stakeholder_users(force_refresh=False)
    qr_logs = _load_qr_activation_logs(force_refresh=False)
    identity_registry = _load_or_build_identity_registry(
        ws=ws,
        agency_accounts=agency_accounts,
        stakeholder_users=stakeholder_users,
        qr_logs=qr_logs,
        force_refresh=False,
    )
    if isinstance(ws.get("campaigns"), list):
        reg_camps = identity_registry.get("campaigns") if isinstance(identity_registry.get("campaigns"), dict) else {}
        enriched_camps = []
        for c in ws["campaigns"]:
            if not isinstance(c, dict):
                continue
            cid_key = _tid.normalize_id(c.get("id") or c.get("campaignId") or "")
            rlink = reg_camps.get(cid_key) if cid_key else None
            if isinstance(rlink, dict):
                enriched_camps.append({
                    **c,
                    "agencyId": rlink.get("agencyId") or c.get("agencyId") or c.get("agencyCode") or "",
                    "agencyCode": rlink.get("agencyId") or c.get("agencyCode") or "",
                    "agencyName": rlink.get("agencyName") or c.get("agencyName") or "",
                    "agencyStakeholderId": rlink.get("agencyStakeholderId") or c.get("agencyStakeholderId") or "",
                    "stakeholderLinks": rlink.get("stakeholderLinks") or c.get("stakeholderLinks") or {},
                    "stakeholderIds": rlink.get("stakeholderIds") or c.get("stakeholderIds") or [],
                    "qrBinding": rlink.get("qrBinding") or c.get("qrBinding") or {},
                    "identityMatch": rlink.get("identityMatch") or c.get("identityMatch") or {},
                })
            else:
                enriched_camps.append(c)
        ws["campaigns"] = enriched_camps

    return {
        "success": True,
        "syncVersion": _SYNC_VERSION,
        "hasWorkspace": has_workspace,
        "workspace": ws if has_workspace else {},
        "pipeline": pipelines.get(campaign_id),
        "stakeholderProfiles": st_profiles,
        "stakeholderJobs": st_jobs,
        "boardSignals": {
            "all": board_sigs.get("all") or {},
            "byRole": board_sigs.get("byRole") or {},
        },
        "supabaseProofs": supabase_proofs,
        "boardProofs": board_proofs,
        "iboxFeeds": ibox_feeds,
        "stakeholderDispatches": dispatches,
        "supabaseBucket": supabase_bucket,
        "appState": app_state,
        "agencies": list((identity_registry.get("agencies") or {}).values()),
        "stakeholderUsers": [
            {k: v for k, v in u.items() if k not in ("passwordHash", "passwordSalt", "password")}
            for u in stakeholder_users
            if isinstance(u, dict)
        ],
        "qrActivationLogs": qr_logs[:40],
        "identityRegistry": identity_registry,
    }


def get_db_overview() -> dict:
    _prefetch_state_documents(include_events=True)
    ws = load_workspace(force_refresh=False)
    pipelines = load_pipelines(force_refresh=False)
    proofs = load_proofs(force_refresh=False)
    events = load_workflow_events(force_refresh=False)
    app_state = load_app_state(force_refresh=False)
    board_sigs = load_board_signals(force_refresh=False)
    ibox_feeds = load_ibox_feeds(force_refresh=False)
    dispatches = load_stakeholder_dispatches(force_refresh=False)
    imgs = compact_bucket_index(force_refresh=False)

    counts = {
        "workspace_campaigns": len(ws.get("campaigns") or []),
        "workspace_brands": len(ws.get("brands") or []),
        "workspace_partners": len(ws.get("partners") or []),
        "workspace_assets": len(ws.get("assets") or []),
        "workspace_orders": len(ws.get("orders") or []),
        "board_workflow": len(app_state.get("boardWorkflow") or {}),
        "ibox_feeds": len(ibox_feeds),
        "stakeholder_dispatches": len(dispatches),
        "pipelines": len(pipelines),
        "stakeholder_proofs": len(proofs),
        "workflow_events": len(events),
        "board_signals": len(board_sigs.get("byRole") or {}),
        "app_state": len(app_state),
        "images_bucket": int(imgs.get("count") or 0),
    }
    return {
        "provider": "supabase",
        "database": _database_label(),
        "bucket": SUPABASE_BUCKET,
        "tables": list(counts.keys()),
        "counts": counts,
        "totalRecords": sum(counts.values()),
    }



def _serialize_value(val):
    if isinstance(val, datetime):
        return val.isoformat()
    if isinstance(val, list):
        return [_serialize_value(v) for v in val]
    if isinstance(val, dict):
        return {k: _serialize_value(v) for k, v in val.items() if k != "_id"}
    return val


def _clean_doc(doc, include_id=False):
    if not doc:
        return None
    cleaned = {}
    if include_id and "id" in doc:
        cleaned["id"] = str(doc["id"])
    for k, v in doc.items():
        if k == "_id":
            continue
        cleaned[k] = _serialize_value(v)
    return cleaned


def build_role_prompt(role: str, slot: int, brand_name: str = "RAMRAJ COTTON", artwork_desc: str = "") -> str:
    brand_ctx = f" Brand: {brand_name}." if brand_name else ""
    art_ctx = f" {artwork_desc.strip()}" if artwork_desc and artwork_desc.strip() else ""
    if role == "printer":
        if slot == 1:
            return (
                "Using the exact design from the provided reference image of the brand’s uploaded poster, "
                "generate a realistic professional photograph of a large-format digital printer that has just finished printing that same poster. "
                "The finished poster is partially ejected from the machine and clearly shows the complete brand design with accurate colors, layout, "
                "and details matching the reference image. Soft studio lighting highlights the printer and the freshly printed poster. "
                "Clean modern print shop environment, slightly blurred background. "
                f"Photorealistic, sharp focus on the printed poster so the brand design is fully recognizable.{brand_ctx}{art_ctx}"
            )
        return (
            "Using the exact design from the provided reference image of the brand’s uploaded poster, "
            "generate a realistic photograph of a professional installer carefully collecting the finished printed poster. "
            "The poster (rolled or flat with protective packaging) clearly displays the brand’s design matching the reference image. "
            "Soft natural lighting, clean modern print facility in the background. "
            "Focus on the installer handling the poster so the brand design remains clearly visible. "
            f"Photorealistic, professional atmosphere.{brand_ctx}{art_ctx}"
        )
    if role == "installer":
        if slot == 1:
            return (
                "Using the exact design from the provided reference image of the brand’s uploaded poster/product, "
                "generate a realistic photograph of an installer receiving the finished fabricated product from a fabricator. "
                "The product packaging or the product itself clearly shows the brand design matching the reference image. "
                "Industrial but clean workshop loading area, natural daylight mixed with soft workshop lighting. "
                f"Focus on the handover so the brand design is recognizable. Photorealistic style.{brand_ctx}{art_ctx}"
            )
        return (
            "Using the exact design from the provided reference image of the brand’s uploaded poster, "
            "generate a realistic photograph of a professional installer standing next to the freshly installed poster/signage "
            "on a clean modern wall or storefront. The installed poster clearly displays the complete brand design matching the reference image, "
            "looking neat and professionally mounted. Soft natural lighting, contemporary commercial environment. "
            f"Sharp focus on the installed poster so the brand design is fully visible. Photorealistic.{brand_ctx}{art_ctx}"
        )
    if role == "fabricator":
        if slot == 1:
            return (
                "Using the exact design from the provided reference image of the brand’s uploaded poster/product, "
                "generate a realistic professional photograph of a fabricator’s workshop showing the completed fabricated product "
                "neatly arranged and ready for collection. The finished product clearly shows the brand design matching the reference image "
                "with accurate colors and details. Soft industrial lighting, clean organized workshop. "
                f"Focus on the finished product so the brand design is prominent. Photorealistic style.{brand_ctx}{art_ctx}"
            )
        return (
            "Using the exact design from the provided reference image of the brand’s uploaded poster/product, "
            "generate a realistic photograph of a logistics worker carefully collecting the finished product from the fabricator’s workshop. "
            "The product or its packaging clearly displays the brand design matching the reference image. "
            "Clean industrial loading area, soft natural and workshop lighting. "
            f"Focus on the handover moment with the brand design visible. Photorealistic.{brand_ctx}{art_ctx}"
        )
    if role == "logistics":
        return (
            "Using the exact design from the provided reference image of the brand’s uploaded poster/product, "
            "generate a realistic professional photograph of a logistics worker handing over the packaged product to an installer "
            "at a job site or commercial location. The product packaging clearly shows the brand design matching the reference image. "
            "Soft natural daylight, clean commercial background. Focus on the secure handover so the brand design remains recognizable. "
            f"Photorealistic, professional mood.{brand_ctx}{art_ctx}"
        )
    if role == "proof-runner":
        if slot == 1:
            return (
                "Using the exact design from the provided reference image of the brand’s uploaded poster, "
                "generate a clean modern smartphone screen mockup showing a barcode/QR scanner interface. "
                "The phone screen displays a scanning frame, and in the background or preview area the brand’s design "
                "from the reference image is partially visible. Minimal clean UI, soft lighting on the phone, "
                f"high-resolution realistic smartphone rendering.{brand_ctx}{art_ctx}"
            )
        return (
            "Using the exact design from the provided reference image of the brand’s uploaded poster/product, "
            "generate a realistic photograph of a professional man (proof runner) holding a smartphone and scanning a barcode/QR code "
            "on the product or poster. The product/poster clearly shows the brand design matching the reference image, "
            "and the phone screen displays the scanner interface. Soft natural lighting, clean commercial environment. "
            f"Focus on the phone screen and the product so both the scanner UI and the brand design are clearly visible. Photorealistic style.{brand_ctx}{art_ctx}"
        )
    if role == "completed":
        if slot == 1:
            return (
                "Using the exact design from the provided reference image of the brand’s uploaded poster, "
                "generate a photorealistic commercial photograph of the completed installation on a clean modern commercial facade in bright "
                "natural daylight. The poster/signage clearly displays the complete brand design matching the reference image. "
                f"4K photorealistic commercial photography.{brand_ctx}{art_ctx}"
            )
        return (
            f"Create a photorealistic executive advertising audit scene showing a modern corporate agency review table with digital "
            f"tablet and audit reports certifying the successful completion and live performance of the campaign for {brand_name}. "
            f"Professional commercial aesthetic, clear natural lighting, 4K resolution.{art_ctx}"
        )
    if role == "daily-audit":
        if slot == 1:
            return (
                "Using the exact design from the provided reference image of the brand’s uploaded poster, "
                "generate a photorealistic wide-angle camera photograph from an elevated fixed smart IoT iBox camera "
                "mounted opposite a large outdoor highway unipole billboard in crisp bright morning daylight (8:30 AM). "
                "The billboard clearly displays the complete brand design matching the reference image with accurate colors "
                f"and layout. Clear blue morning sky, urban Indian avenue traffic below, sharp focus, 4K CCTV/iBox optical clarity.{brand_ctx}{art_ctx}"
            )
        if slot == 2:
            return (
                "Using the exact design from the provided reference image of the brand’s uploaded poster, "
                "generate a photorealistic wide-angle camera photograph from an elevated fixed smart IoT iBox camera "
                "mounted opposite a large outdoor highway unipole billboard at dusk/evening (7:45 PM). "
                "The billboard is brightly and evenly illuminated by overhead LED floodlights against a deep twilight sky, "
                "vividly displaying the exact brand design matching the reference image. Illuminated city traffic below, "
                f"high-contrast nighttime camera clarity.{brand_ctx}{art_ctx}"
            )
        if slot == 3:
            return (
                "Using the exact design from the provided reference image of the brand’s uploaded poster, "
                "generate a photorealistic ground-level street audit photograph taken in bright morning sunlight (10:30 AM) "
                "looking up at a large mounted outdoor unipole billboard displaying the exact brand design matching the reference image. "
                "In the foreground, a certified field ProofRunner inspector wearing a high-visibility safety vest and holding a "
                f"smartphone is logging morning verification. Crisp natural daylight, realistic commercial street photography.{brand_ctx}{art_ctx}"
            )
        return (
            "Using the exact design from the provided reference image of the brand’s uploaded poster, "
            "generate a photorealistic ground-level evening street audit photograph taken at night (8:15 PM) "
            "looking up at a floodlit outdoor unipole billboard vividly displaying the exact brand design matching the reference image "
            "under bright overhead LED spotlights. In the foreground, a field ProofRunner inspector in a reflective safety vest "
            f"holds a glowing smartphone verifying nighttime billboard illumination. Photorealistic 4K photography.{brand_ctx}{art_ctx}"
        )
    return (
        "Using the exact design from the provided reference image of the brand’s uploaded poster, "
        f"generate a photorealistic commercial advertising production scene for {brand_name}. Ultra-realistic 4K photography.{art_ctx}"
    )


# =========================================================
# Page Routes (19 Routes Matching Original React Router)
# =========================================================

_PROTECTED_PAGE_PREFIXES = (
    "/home",
    "/brand",
    "/ooh-ad-exchange",
    "/ooh-media-bazaar",
    "/ooh-partners",
    "/ooh-bazaar",
    "/eye-store",
    "/agency/profile",
    "/campaigns/",
)


_AGENCY_ONLY_PREFIXES = (
    "/home",
    "/ooh-ad-exchange",
    "/ooh-media-bazaar",
    "/ooh-partners",
    "/ooh-bazaar",
    "/eye-store",
    "/agency/profile",
)
_BRAND_ONLY_PREFIXES = (
    "/brand",
)


def _matches_prefixes(path: str, prefixes: tuple[str, ...]) -> bool:
    return any(path == p or path.startswith(p + "/") or (p.endswith("/") and path.startswith(p)) for p in prefixes)


def _default_home_for_role(role: str | None) -> str:
    return "/brand" if str(role or "").strip().lower() == "brand" else "/home"


def _is_path_allowed_for_role(path: str, role: str | None) -> bool:
    r = str(role or "agency").strip().lower()
    if r == "brand":
        return not _matches_prefixes(path, _AGENCY_ONLY_PREFIXES)
    return not _matches_prefixes(path, _BRAND_ONLY_PREFIXES)


@app.before_request
def _require_signin_for_dashboards():
    path = request.path or "/"
    if path.startswith("/api/") or path.startswith("/static/") or path.startswith("/assets/") or path.startswith("/media/"):
        return None
    if _matches_prefixes(path, _PROTECTED_PAGE_PREFIXES):
        if not session.get("authenticated"):
            next_path = request.full_path.rstrip("?")
            return redirect(url_for("page_signin", next=next_path))
        role = str(session.get("role") or "agency").strip().lower()
        if not _is_path_allowed_for_role(path, role):
            return redirect(_default_home_for_role(role))
    return None


@app.route("/")
def page_welcome():
    if session.get("authenticated"):
        role = str(session.get("role") or "agency").strip().lower()
        return redirect(session.get("target") or _default_home_for_role(role))
    return redirect(url_for("page_signin"))


@app.route("/register")
@app.route("/register/")
def page_register():
    return render_template("register.html", page_title="Register Agency | TAARAA OS")


@app.route("/register/review")
def page_register_review():
    return render_template("register_review.html", page_title="Review Agency Details | TAARAA OS")


@app.route("/register/success")
def page_register_success():
    return render_template("register_success.html", page_title="Registration Success | TAARAA OS")


@app.route("/signin")
def page_signin():
    if session.get("authenticated"):
        role = str(session.get("role") or "agency").strip().lower()
        next_param = (request.args.get("next") or "").strip()
        next_path_only = next_param.split("?", 1)[0]
        if (
            next_param.startswith("/")
            and not next_param.startswith("//")
            and next_path_only not in ("/signin", "/register")
            and _is_path_allowed_for_role(next_path_only, role)
        ):
            return redirect(next_param)
        return redirect(session.get("target") or _default_home_for_role(role))
    return render_template("signin.html", page_title="Sign In | TAARAA OS")


@app.route("/agency/profile")
def page_agency_profile():
    return render_template("agency_profile.html", page_title="Agency Profile | TAARAA OS")


@app.route("/home")
def page_home():
    return render_template("home.html", page_title="Home | TAARAA OS")


@app.route("/ooh-ad-exchange")
def page_ooh_ad_exchange():
    return render_template("ooh_ad_exchange.html", page_title="OOH Ad Exchange | TAARAA OS")


@app.route("/campaigns/<campaign_id>/review")
def page_campaign_review(campaign_id):
    return render_template("campaign_review.html", campaign_id=campaign_id, page_title="Review Campaign | TAARAA OS")


@app.route("/campaigns/<campaign_id>/monitor")
def page_campaign_monitor(campaign_id):
    return render_template("campaign_monitor.html", campaign_id=campaign_id, page_title="Campaign Monitor | TAARAA OS")


@app.route("/ooh-media-bazaar")
def page_ooh_media_bazaar():
    return render_template("ooh_media_bazaar.html", page_title="OOH Media Bazaar | TAARAA OS")


@app.route("/ooh-partners")
def page_ooh_partners():
    return render_template("ooh_partners.html", page_title="OOH Partners | TAARAA OS")


@app.route("/ooh-bazaar")
@app.route("/ooh-bazaar/")
def page_ooh_bazaar():
    return render_template("ooh_bazaar.html", page_title="Reboard | TAARAA OS")


@app.route("/ooh-bazaar/list")
def page_ooh_bazaar_list():
    return render_template("ooh_bazaar_list.html", page_title="List New Asset | TAARAA OS")


@app.route("/eye-store")
def page_eye_store():
    return render_template("eye_store.html", page_title="Eye Store | TAARAA OS")


@app.route("/brand")
def page_brand():
    return render_template("brand.html", page_title="Brand Home | TAARAA OS", initial_section="")


@app.route("/brand/add-campaign")
def page_brand_add_campaign():
    return render_template("brand.html", page_title="AD Campaign | Brand | TAARAA OS", initial_section="add-campaign")


@app.route("/board")
def page_board():
    qs = request.query_string.decode("utf-8", errors="ignore").strip()
    target = f"{BOARD_SITE_URL}/"
    if qs:
        target = f"{target}?{qs}"
    return redirect(target, code=302)


@app.route("/assets/<path:filename>")
def serve_asset(filename):
    return send_from_directory(ASSETS_DIR, filename)


@app.route("/favicon.ico")
def serve_favicon():
    return send_from_directory(STATIC_DIR, "favicon.ico")


@app.route("/favicon.png")
def serve_favicon_png():
    return send_from_directory(os.path.join(STATIC_DIR, "images"), "favicon.png")


@app.errorhandler(404)
def page_not_found(e):
    if request.path.startswith("/api/"):
        return jsonify({"success": False, "error": f"API endpoint not found: {request.path}"}), 404
    return render_template("404.html", page_title="Page Not Found | TAARAA OS"), 404


# =========================================================
# Supabase Unified JSON Database API Routes (TaaraOS/records)
# =========================================================

@app.route("/api/db", methods=["GET"])
@app.route("/api/db/health", methods=["GET"])
def api_db_health():
    connected, _bucket_info, latency_ms, err = check_bucket_health()
    if connected:
        try:
            overview = get_db_overview()
            return jsonify({
                "connected": True,
                "provider": "supabase",
                "database": overview["database"],
                "bucket": SUPABASE_BUCKET,
                "tables": overview["tables"],
                "collections": overview["counts"],
                "totalRecords": overview["totalRecords"],
                "latencyMs": latency_ms,
                "maskedUri": get_masked_summary(),
                **db_health(),
                "timestamp": datetime.now(timezone.utc).isoformat(),
            })
        except Exception as ov_err:
            err = str(ov_err)
    return jsonify({
        "connected": False,
        "provider": "supabase",
        "database": _database_label(),
        "bucket": SUPABASE_BUCKET,
        "tables": [],
        "collections": {},
        "totalRecords": 0,
        "latencyMs": latency_ms,
        "error": err,
        **db_health(),
        "maskedUri": get_masked_summary(),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })


@app.route("/api/db/invalidate", methods=["GET", "POST"])
def api_db_invalidate():
    try:
        body = request.get_json(silent=True) if request.method == "POST" else {}
        raw_paths = (body or {}).get("paths") if isinstance(body, dict) else None
        if not raw_paths:
            qp = (request.args.get("paths") or "").strip()
            raw_paths = [p.strip() for p in qp.split(",") if p.strip()] if qp else None
        clean_paths = [str(p).lstrip("/") for p in raw_paths if p] if isinstance(raw_paths, list) else None
        invalidate_doc_cache(clean_paths)
        with _CACHE_LOCK:
            _IMG_LIST_CACHE["ts"] = 0.0
            _IMG_LIST_CACHE["data"] = None
        ver = _bump_sync_version("peer_invalidate")
        return jsonify({
            "success": True,
            "syncVersion": ver,
            "invalidated": clean_paths or "all",
            "timestamp": datetime.now(timezone.utc).isoformat(),
        })
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/stream", methods=["GET"])
def api_db_stream():
    """Server-Sent Events stream for real-time cross-module live updates."""
    def _gen():
        last_ver = _SYNC_VERSION
        yield f"event: sync\ndata: {json.dumps({'version': last_ver, 'reason': 'connected', 'ts': datetime.now(timezone.utc).isoformat()})}\n\n"
        while True:
            with _SYNC_COND:
                _SYNC_COND.wait(timeout=20.0)
                cur_ver = _SYNC_VERSION
                cur_reason = _SYNC_REASON
            if cur_ver != last_ver:
                last_ver = cur_ver
                yield f"event: sync\ndata: {json.dumps({'version': cur_ver, 'reason': cur_reason, 'ts': datetime.now(timezone.utc).isoformat()})}\n\n"
            else:
                yield ": keepalive\n\n"

    return Response(
        _gen(),
        mimetype="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no", "Connection": "keep-alive"},
    )


@app.route("/api/db/agencies", methods=["GET"])
def api_db_agencies():
    try:
        force = (request.args.get("refresh") or "").strip().lower() in ("1", "true", "yes")
        reg = _load_or_build_identity_registry(force_refresh=force)
        agencies = list((reg.get("agencies") or {}).values())
        return jsonify({"success": True, "count": len(agencies), "agencies": agencies})
    except Exception as err:
        return jsonify({"success": False, "agencies": [], "error": str(err)}), 500


@app.route("/api/db/stakeholder-users", methods=["GET"])
def api_db_stakeholder_users():
    try:
        force = (request.args.get("refresh") or "").strip().lower() in ("1", "true", "yes")
        users = _load_stakeholder_users(force_refresh=force)
        safe = [{k: v for k, v in u.items() if k not in ("passwordHash", "passwordSalt", "password")} for u in users if isinstance(u, dict)]
        return jsonify({"success": True, "count": len(safe), "users": safe})
    except Exception as err:
        return jsonify({"success": False, "users": [], "error": str(err)}), 500


@app.route("/api/db/qr-activations", methods=["GET"])
def api_db_qr_activations():
    try:
        force = (request.args.get("refresh") or "").strip().lower() in ("1", "true", "yes")
        cid = _tid.normalize_id(request.args.get("campaignId") or "")
        logs = _load_qr_activation_logs(force_refresh=force)
        if cid:
            logs = [x for x in logs if isinstance(x, dict) and _tid.normalize_id(x.get("campaignId") or "") == cid]
        return jsonify({"success": True, "count": len(logs), "logs": logs[:100]})
    except Exception as err:
        return jsonify({"success": False, "logs": [], "error": str(err)}), 500


@app.route("/api/db/identity-links", methods=["GET"])
def api_db_identity_links():
    try:
        force = (request.args.get("refresh") or "").strip().lower() in ("1", "true", "yes")
        reg = _load_or_build_identity_registry(force_refresh=force)
        cid = _tid.normalize_id(request.args.get("campaignId") or "")
        if cid:
            return jsonify({"success": True, "campaignId": cid, "link": (reg.get("campaigns") or {}).get(cid), "registry": reg})
        return jsonify({"success": True, "registry": reg})
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/migrate", methods=["POST"])
def api_db_migrate():
    body = request.get_json(silent=True) or {}
    dry_run_arg = (request.args.get("dry_run") or "").strip().lower() in ("1", "true", "yes")
    overwrite_arg = (request.args.get("overwrite") or "").strip().lower() in ("1", "true", "yes")
    dry_run = bool(body.get("dryRun", body.get("dry_run", dry_run_arg)))
    overwrite = bool(body.get("overwrite", overwrite_arg))
    result = migrate_bucket_json_to_db(dry_run=dry_run, overwrite=overwrite, verbose=False)
    if result.get("success"):
        return jsonify(result), 200
    status_code = 503 if result.get("hint") else 500
    return jsonify(result), status_code


@app.route("/api/db/sync-pending", methods=["POST"])
def api_db_sync_pending():
    result = sync_pending_local_documents()
    return jsonify(result), (200 if result.get("success") else 503)


@app.route("/api/db/pipeline", methods=["GET", "POST"])
def api_db_pipeline():
    try:
        if request.method == "GET":
            campaign_id = request.args.get("campaignId", "CMP-004")
            pipelines = load_pipelines(force_refresh=False)
            return jsonify({"success": True, "pipeline": pipelines.get(campaign_id)})

        body = request.get_json(silent=True) or {}
        campaign_id = body.get("campaignId") or "CMP-004"
        doc_to_save = {k: v for k, v in body.items() if k != "_id"}
        doc_to_save["campaignId"] = campaign_id
        doc_to_save["lastUpdated"] = doc_to_save.get("lastUpdated") or datetime.now(timezone.utc).isoformat()
        save_pipeline_doc(campaign_id, doc_to_save)
        return jsonify({"success": True, "id": campaign_id})
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/proof", methods=["POST"])
def api_db_proof():
    try:
        body = request.get_json(silent=True) or {}
        doc = {k: v for k, v in body.items() if k != "_id"}
        new_id = append_proof(doc)
        return jsonify({"success": True, "id": new_id})
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/proofs", methods=["GET"])
def api_db_proofs():
    try:
        limit = int(request.args.get("limit", 20))
        proofs = load_proofs(force_refresh=False)[:limit]
        return jsonify({"success": True, "proofs": proofs})
    except Exception as err:
        return jsonify({"success": False, "proofs": [], "error": str(err)}), 500


@app.route("/api/pricing/calculate-asset-area", methods=["POST"])
def api_pricing_calculate_asset_area():
    try:
        body = request.get_json(silent=True) or {}
        info = _pe.calculate_asset_area(
            width=body.get("width"),
            height=body.get("height"),
            measurement_unit=body.get("measurementUnit") or body.get("measurement_unit") or "ft",
        )
        return jsonify({
            "success": True,
            "width": info["width"],
            "height": info["height"],
            "measurementUnit": info["measurementUnit"],
            "measurementUnitLabel": info["measurementUnitLabel"],
            "totalAreaSqFt": info["totalAreaSqFt"],
            "totalAreaSqM": info["totalAreaSqM"],
            "areaDisplay": info["areaDisplay"],
        })
    except ValueError as verr:
        return jsonify({"success": False, "error": str(verr)}), 400
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/pricing/calculate-proof-runner", methods=["POST"])
def api_pricing_calculate_proof_runner():
    try:
        body = request.get_json(silent=True) or {}
        ws = load_workspace(force_refresh=False)
        ws_assets = [a for a in (ws.get("assets") or []) if isinstance(a, dict)]
        asset_by_id = {str(a.get("id")): a for a in ws_assets if a.get("id")}

        req_assets: list[dict[str, Any]] = []
        if isinstance(body.get("assets"), list) and body["assets"]:
            req_assets = [a for a in body["assets"] if isinstance(a, dict)]
        else:
            for aid in (body.get("assetIds") or []):
                if str(aid) in asset_by_id:
                    req_assets.append(asset_by_id[str(aid)])

        origin_in = body.get("origin") if isinstance(body.get("origin"), dict) else {}
        origin_record = {
            "name": origin_in.get("name") or body.get("name") or "Proof Runner",
            "location": origin_in.get("location") or body.get("location") or body.get("originLocation") or "",
            "pincode": origin_in.get("pincode") or body.get("pincode") or "",
            "latitude": origin_in.get("latitude") if origin_in.get("latitude") not in (None, "") else body.get("latitude"),
            "longitude": origin_in.get("longitude") if origin_in.get("longitude") not in (None, "") else body.get("longitude"),
            "link": origin_in.get("link") or body.get("link") or "",
        }
        quote = _pe.calculate_proof_runner_quote(
            rate_per_km=body.get("ratePerKm") if body.get("ratePerKm") not in (None, "") else body.get("pricingRate"),
            origin_record=origin_record,
            assets=req_assets,
            use_external_routing=bool(body.get("useExternalRouting", True)),
        )
        return jsonify(quote), (200 if quote.get("success") else 400)
    except Exception as err:
        return jsonify({"success": False, "errors": [str(err)]}), 500


@app.route("/api/pricing/calculate-campaign", methods=["POST"])
def api_pricing_calculate_campaign():
    try:
        body = request.get_json(silent=True) or {}
        ws = load_workspace(force_refresh=False)
        ws_assets = [a for a in (ws.get("assets") or []) if isinstance(a, dict)]
        ws_partners = [p for p in (ws.get("partners") or []) if isinstance(p, dict)]
        asset_by_id = {str(a.get("id")): a for a in ws_assets if a.get("id")}
        partner_by_id = {str(p.get("id")): p for p in ws_partners if p.get("id")}

        # Allow optional client-side unsaved items to be merged cleanly by ID
        if isinstance(body.get("assets"), list):
            for a in body["assets"]:
                if isinstance(a, dict) and a.get("id"):
                    asset_by_id[str(a["id"])] = a
        if isinstance(body.get("partners"), list):
            for p in body["partners"]:
                if isinstance(p, dict) and p.get("id"):
                    partner_by_id[str(p["id"])] = p

        raw_asset_ids = body.get("assetIds")
        if isinstance(raw_asset_ids, list):
            sel_asset_ids = [str(x) for x in raw_asset_ids if x]
            matched_assets = [asset_by_id[aid] for aid in sel_asset_ids if aid in asset_by_id]
        elif isinstance(body.get("assets"), list):
            matched_assets = [a for a in body["assets"] if isinstance(a, dict)]
        else:
            matched_assets = []

        raw_partner_ids = (
            body.get("partnerIds")
            if isinstance(body.get("partnerIds"), list)
            else body.get("participantIds")
            if isinstance(body.get("participantIds"), list)
            else None
        )
        raw_participants = body.get("participants")
        if raw_partner_ids is not None:
            sel_partner_ids = [str(x) for x in raw_partner_ids if x]
            matched_partners = [partner_by_id[pid] for pid in sel_partner_ids if pid in partner_by_id]
        elif isinstance(raw_participants, list) and raw_participants and isinstance(raw_participants[0], dict):
            matched_partners = [p for p in raw_participants if isinstance(p, dict)]
        elif isinstance(raw_participants, list):
            sel_partner_ids = [str(x) for x in raw_participants if x]
            matched_partners = [partner_by_id[pid] for pid in sel_partner_ids if pid in partner_by_id]
        else:
            matched_partners = []

        result = _pe.calculate_campaign_pricing(
            assets=matched_assets,
            participants=matched_partners,
            start_date=body.get("startDate") or body.get("start"),
            end_date=body.get("endDate") or body.get("end"),
            campaign_days=body.get("campaignDays") or body.get("days"),
            logistics_recurring=bool(body.get("logisticsRecurring", False)),
            proof_runner_recurring=bool(body.get("proofRunnerRecurring", False)),
            use_external_routing=bool(body.get("useExternalRouting", True)),
        )
        return jsonify(result), (200 if result.get("success") else 400)
    except Exception as err:
        return jsonify({"success": False, "errors": [str(err)]}), 500


@app.route("/api/db/campaigns", methods=["GET", "POST"])
@app.route("/api/db/campaign", methods=["POST"])
def api_db_campaigns():
    try:
        if request.method == "GET":
            ws = load_workspace(force_refresh=False)
            return jsonify({"success": True, "campaigns": ws.get("campaigns") or []})

        body = request.get_json(silent=True)
        if isinstance(body, dict) and (isinstance(body.get("campaign"), dict) or body.get("id")):
            camp_obj = body.get("campaign") if isinstance(body.get("campaign"), dict) else body
            res = save_campaign_record(
                camp_obj,
                agency=body.get("agency") if isinstance(body.get("agency"), dict) else None,
                creative_data_url=body.get("creativeDataUrl"),
                creative_file_name=body.get("creativeFileName"),
            )
            return jsonify(res)

        incoming = body if isinstance(body, list) else ([body] if body else [])
        ws = load_workspace(force_refresh=True)
        by_id = {str(c["id"]): c for c in (ws.get("campaigns") or []) if isinstance(c, dict) and c.get("id")}
        for c in incoming:
            if isinstance(c, dict) and c.get("id"):
                clean_c = _sanitize_campaign_dict(c)
                by_id[str(clean_c["id"])] = clean_c
        ws["campaigns"] = list(by_id.values())
        ws["lastUpdated"] = datetime.now(timezone.utc).isoformat()
        save_workspace_payload({"campaigns": ws["campaigns"], "lastUpdated": ws["lastUpdated"]})
        return jsonify({"success": True, "count": len(incoming)})
    except ValueError as verr:
        return jsonify({"success": False, "error": str(verr)}), 400
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/campaigns/<campaign_id>", methods=["DELETE"])
@app.route("/api/db/campaigns/<campaign_id>/delete", methods=["POST"])
def api_db_delete_campaign(campaign_id):
    try:
        res = delete_campaign_record(campaign_id)
        return jsonify(res)
    except ValueError as verr:
        return jsonify({"success": False, "error": str(verr)}), 400
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/campaigns/<campaign_id>/push-stakeholders", methods=["POST"])
@app.route("/api/db/push-to-stakeholders", methods=["POST"])
def api_db_push_to_stakeholders(campaign_id=None):
    try:
        body = request.get_json(silent=True) or {}
        camp_obj = body.get("campaign") if isinstance(body.get("campaign"), dict) else None
        cid = str(campaign_id or body.get("campaignId") or (camp_obj or {}).get("id") or "").strip()
        if not cid:
            return jsonify({"success": False, "error": "campaignId is required"}), 400
        res = push_campaign_to_stakeholders(
            cid,
            campaign_payload=camp_obj,
            agency=body.get("agency") if isinstance(body.get("agency"), dict) else None,
            roles=body.get("roles") if isinstance(body.get("roles"), list) else None,
        )
        return jsonify(res)
    except ValueError as verr:
        return jsonify({"success": False, "error": str(verr)}), 400
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/stakeholders/dispatches", methods=["GET"])
def api_db_stakeholder_dispatches():
    try:
        role_filter = normalize_role(request.args.get("role", ""))
        raw_map = load_stakeholder_dispatches(force_refresh=False)
        items = list(raw_map.values())
        if role_filter:
            items = [
                d for d in items
                if isinstance(d, dict) and (not d.get("roles") or role_filter in d.get("roles", []))
            ]
        items.sort(key=lambda d: str(d.get("pushedAt") or d.get("updatedAt") or ""), reverse=True)
        by_cid = {str(d.get("campaignId") or d.get("id")): d for d in items if d.get("campaignId") or d.get("id")}
        return jsonify({"success": True, "count": len(items), "dispatches": items, "byCampaignId": by_cid})
    except Exception as err:
        return jsonify({"success": False, "dispatches": [], "byCampaignId": {}, "error": str(err)}), 500


@app.route("/api/db/workflow-event", methods=["POST"])
@app.route("/api/db/event", methods=["POST"])
def api_db_workflow_event():
    try:
        body = request.get_json(silent=True) or {}
        doc = {k: v for k, v in body.items() if k != "_id"}
        new_id = append_workflow_event(doc)
        return jsonify({"success": True, "id": new_id})
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/workflow-events", methods=["GET"])
@app.route("/api/db/events", methods=["GET"])
def api_db_workflow_events():
    try:
        limit = int(request.args.get("limit", 50))
        events = load_workflow_events(force_refresh=False)[:limit]
        return jsonify({"success": True, "events": events})
    except Exception as err:
        return jsonify({"success": False, "events": [], "error": str(err)}), 500


@app.route("/api/db/config", methods=["POST"])
def api_db_config():
    return jsonify({
        "success": True,
        "provider": "supabase",
        "database": _database_label(),
        "bucket": SUPABASE_BUCKET,
    })


@app.route("/api/db/workspace", methods=["POST"])
def api_db_workspace():
    try:
        body = request.get_json(silent=True) or {}
        ws, counts = save_workspace_payload(body)
        if "cart" in body:
            update_app_state_kv({"cart": body.get("cart") or {}, "workspace_meta": {"lastUpdated": ws["lastUpdated"]}})
        return jsonify({"success": True, "counts": counts, "lastUpdated": ws["lastUpdated"]})
    except ValueError as verr:
        return jsonify({"success": False, "error": str(verr)}), 400
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/stakeholder/<role>", methods=["GET", "POST"])
def api_db_stakeholder(role):
    safe_role = normalize_role(role)
    if not safe_role:
        return jsonify({"success": False, "error": "Invalid stakeholder role"}), 400
    try:
        if request.method == "GET":
            sdoc = load_stakeholder(safe_role, force_refresh=False)
            disp_map = load_stakeholder_dispatches(force_refresh=False)
            role_dispatches = [
                d for d in disp_map.values()
                if isinstance(d, dict) and (not d.get("roles") or safe_role in d.get("roles", []))
            ]
            merged_dispatches = list(sdoc.get("dispatchedCampaigns") or (sdoc.get("jobs") or {}).get("incomingAgencyJobs") or [])
            seen_cids = {str(x.get("campaignId") or x.get("id") or "") for x in merged_dispatches if isinstance(x, dict)}
            for d in role_dispatches:
                dcid = str(d.get("campaignId") or d.get("id") or "")
                if dcid and dcid not in seen_cids:
                    merged_dispatches.append(d)
                    seen_cids.add(dcid)
            merged_dispatches.sort(key=lambda x: str(x.get("pushedAt") or x.get("updatedAt") or ""), reverse=True)
            return jsonify({
                "success": True,
                "role": safe_role,
                "profile": sdoc.get("profile"),
                "jobs": sdoc.get("jobs"),
                "dispatchedCampaigns": merged_dispatches,
            })
        body = request.get_json(silent=True) or {}
        save_stakeholder(safe_role, body)
        return jsonify({"success": True, "role": safe_role})
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/board-signals", methods=["GET", "POST"])
def api_db_board_signals():
    try:
        if request.method == "GET":
            sigs = load_board_signals(force_refresh=False)
            return jsonify({"success": True, "signals": sigs.get("all") or {}, "byRole": sigs.get("byRole") or {}})

        body = request.get_json(silent=True) or {}
        role = body.get("role")
        payload = body.get("payload")
        all_signals = body.get("allSignals")
        save_board_signals(role, payload, all_signals)
        try:
            append_workflow_event({
                "eventType": "BOARD_SIGNAL_PUSHED",
                "role": role or "all",
                "details": {"role": role or "all"},
            })
        except Exception:
            pass
        return jsonify({"success": True})
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/kv/<key>", methods=["GET"])
def api_db_kv_get(key):
    try:
        app_state = load_app_state(force_refresh=False)
        return jsonify({"success": True, "key": key, "value": app_state.get(key)})
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/kv", methods=["POST"])
def api_db_kv_set():
    try:
        body = request.get_json(silent=True) or {}
        if isinstance(body.get("items"), dict):
            update_app_state_kv(body["items"])
            return jsonify({"success": True, "count": len(body["items"])})
        key = (body.get("key") or "").strip()
        if not key:
            return jsonify({"success": False, "error": "key required"}), 400
        update_app_state_kv({key: body.get("value")})
        return jsonify({"success": True, "key": key})
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/state", methods=["GET"])
def api_db_state():
    try:
        campaign_id = request.args.get("campaignId", "CMP-004")
        return jsonify(load_full_db_state(campaign_id))
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/sync-all", methods=["POST"])
def api_db_sync_all():
    try:
        body = request.get_json(silent=True) or {}
        result = sync_all_state(body)
        return jsonify({
            "success": True,
            "synced": result.get("counts") or {},
            "boardWorkflowCount": result.get("boardWorkflowCount", 0),
            "campaignsCount": result.get("campaignsCount", 0),
        })
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/overview", methods=["GET"])
def api_db_overview():
    try:
        overview = get_db_overview()
        return jsonify({"success": True, **overview})
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


# =========================================================
# OpenAI, Image Proxy & Supabase Storage Endpoints
# =========================================================

@app.route("/api/config/public", methods=["GET"])
def api_config_public():
    return jsonify({
        "supabaseUrl": SUPABASE_URL,
        "supabasePublishableKey": SUPABASE_PUBLISHABLE_KEY,
        "supabaseJwksUrl": SUPABASE_JWKS_URL,
        "supabaseBucket": SUPABASE_BUCKET,
        "supabasePublicUrl": SUPABASE_PUBLIC_BASE,
        "database": _database_label(),
        "boardSiteUrl": BOARD_SITE_URL,
        "openaiConfigured": bool(OPENAI_API_KEY),
    })


IMAGE_MODELS = ["gpt-image-2", "gpt-image-2.6-sunburst", "gpt-image-1.5", "gpt-image-1-mini"]


def _load_reference_image_bytes(ref_str: str):
    """Resolve a brand reference image (data URL, /assets/*, or http(s) URL) to (filename, bytes, mime)."""
    if not ref_str or not isinstance(ref_str, str):
        return None
    ref = ref_str.strip()
    if not ref or ref.startswith("data:image/svg+xml") or ref.lower().endswith(".svg"):
        return None

    if ref.startswith("data:image/"):
        match = re.match(r"^data:(image/(?:png|jpeg|jpg|webp));base64,(.+)$", ref, re.IGNORECASE | re.DOTALL)
        if not match:
            return None
        mime = match.group(1).lower()
        if mime == "image/jpg":
            mime = "image/jpeg"
        ext = "jpg" if mime == "image/jpeg" else mime.split("/")[1]
        try:
            raw = base64.b64decode(match.group(2))
            return (f"reference.{ext}", raw, mime)
        except Exception:
            return None

    if ref.startswith("/assets/") or ref.startswith("/media/"):
        is_media = ref.startswith("/media/")
        rel = ref[len("/media/" if is_media else "/assets/"):].lstrip("/\\")
        base_root = os.path.realpath(MEDIA_DIR if is_media else ASSETS_DIR)
        full_path = os.path.realpath(os.path.join(base_root, rel))
        if not full_path.startswith(base_root + os.sep) or not os.path.isfile(full_path):
            return None
        ext = os.path.splitext(full_path)[1].lower()
        mime_map = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}
        mime = mime_map.get(ext)
        if not mime:
            return None
        try:
            with open(full_path, "rb") as f:
                return (os.path.basename(full_path), f.read(), mime)
        except Exception:
            return None

    parsed = urlparse(ref)
    if parsed.scheme in ("http", "https"):
        try:
            resp = requests.get(ref, timeout=10)
            if not resp.ok:
                return None
            ct = (resp.headers.get("Content-Type") or "").split(";")[0].strip().lower()
            if not ct.startswith("image/") or "svg" in ct:
                return None
            if ct == "image/jpg":
                ct = "image/jpeg"
            ext = "jpg" if ct == "image/jpeg" else ct.split("/")[1]
            return (f"reference.{ext}", resp.content, ct)
        except Exception:
            return None

    return None


def _parse_openai_error(resp):
    try:
        err = (resp.json() or {}).get("error") or {}
        code = err.get("code") or err.get("type") or f"http_{resp.status_code}"
        msg = err.get("message") or f"OpenAI HTTP {resp.status_code}"
        return code, msg
    except Exception:
        return f"http_{resp.status_code}", f"OpenAI HTTP {resp.status_code}"


@app.route("/api/openai/status", methods=["GET"])
def api_openai_status():
    key = OPENAI_API_KEY or ""
    masked = f"{key[:10]}...{key[-6:]}" if len(key) > 16 else ("configured" if key else "")
    payload: dict[str, Any] = {
        "configured": bool(key),
        "maskedKey": masked,
        "models": IMAGE_MODELS,
    }
    if request.args.get("probe") == "1" and key:
        try:
            resp = requests.get(
                "https://api.openai.com/v1/models",
                headers={"Authorization": f"Bearer {key}"},
                timeout=12,
            )
            payload["probeStatus"] = resp.status_code
            payload["modelsAvailable"] = resp.ok
            if resp.ok:
                available = {m.get("id") for m in resp.json().get("data", []) if m.get("id")}
                payload["enabledImageModels"] = [m for m in IMAGE_MODELS if m in available]
            else:
                code, msg = _parse_openai_error(resp)
                payload["errorCode"] = code
                payload["error"] = msg
        except Exception as err:
            payload["modelsAvailable"] = False
            payload["error"] = str(err)
    return jsonify(payload)


@app.route("/api/openai/generate-image", methods=["POST"])
def api_openai_generate_image():
    body = request.get_json(silent=True) or {}
    role = body.get("role", "printer")
    slot = int(body.get("slot", 1) or 1)
    try:
        day_num = max(1, int(body.get("day") or 1))
    except Exception:
        day_num = 1
    campaign_id = (body.get("campaignId") or "").strip()
    campaign_name = (body.get("campaignName") or "").strip()
    brand_name = body.get("brandName", "RAMRAJ COTTON")
    prompt = (body.get("prompt") or "").strip() or build_role_prompt(role, slot, brand_name)
    reference_image = body.get("referenceImage") or ""
    quality = (body.get("quality") or "medium").strip() or "medium"
    size = body.get("size", "1536x1024")

    if not OPENAI_API_KEY:
        return jsonify({
            "success": False,
            "error": "OPENAI_API_KEY not configured",
            "errorCode": "missing_api_key",
            "provider": "openai",
            "prompt": prompt,
        })

    ref_img = _load_reference_image_bytes(reference_image)
    if ref_img is None and (campaign_id or brand_name or campaign_name):
        resolved_ref_url = resolve_campaign_creative_url(
            campaign_id=campaign_id,
            brand_name=brand_name,
            campaign_name=campaign_name,
        )
        if resolved_ref_url:
            reference_image = resolved_ref_url
            ref_img = _load_reference_image_bytes(resolved_ref_url)

    def _openai_output_key() -> str:
        ts_ms = int(time.time() * 1000)
        if role == "daily-audit" and campaign_id:
            safe_cid = re.sub(r"[^a-zA-Z0-9._-]", "_", campaign_id) or "campaign"
            return f"campaigns/{safe_cid}/daily_audit/day{day_num:02d}_slot{slot}_{ts_ms}.png"
        return f"openai/{role}_slot{slot}_{ts_ms}.png"

    last_error_code = None
    last_error_msg = None
    last_status = 500

    # Tier 1: Reference Image-to-Image Edit so the generated photo matches the brand's exact poster/product
    if ref_img is not None:
        filename, raw_bytes, mime_type = ref_img
        for model in IMAGE_MODELS:
            try:
                resp = requests.post(
                    "https://api.openai.com/v1/images/edits",
                    headers={"Authorization": f"Bearer {OPENAI_API_KEY}"},
                    data={
                        "model": model,
                        "prompt": prompt[:3900],
                        "size": size,
                        "quality": quality,
                    },
                    files={"image[]": (filename, raw_bytes, mime_type)},
                    timeout=140,
                )
                if resp.ok:
                    data = resp.json()
                    item = (data.get("data") or [{}])[0]
                    if item.get("b64_json"):
                        supabase_url = None
                        uploaded_key = ""
                        try:
                            raw_png = base64.b64decode(item["b64_json"])
                            ok_sb, uploaded_url, obj_key, _err = upload_image_bytes(
                                raw_png,
                                _openai_output_key(),
                                "image/png",
                            )
                            if ok_sb:
                                supabase_url = uploaded_url
                                uploaded_key = obj_key or ""
                        except Exception:
                            pass
                        return jsonify({
                            "success": True,
                            "imageUrl": f"data:image/png;base64,{item['b64_json']}",
                            "supabaseUrl": supabase_url,
                            "objectKey": uploaded_key,
                            "resolvedReferenceUrl": reference_image if isinstance(reference_image, str) and not reference_image.startswith("data:") else "",
                            "prompt": prompt,
                            "provider": f"openai-{model}-edit",
                            "model": model,
                            "usedReferenceImage": True,
                        })
                    if item.get("url"):
                        return jsonify({
                            "success": True,
                            "imageUrl": item["url"],
                            "prompt": prompt,
                            "provider": f"openai-{model}-edit",
                            "model": model,
                            "usedReferenceImage": True,
                        })
                last_status = resp.status_code
                last_error_code, last_error_msg = _parse_openai_error(resp)
                if resp.status_code in (401, 429) or last_error_code in (
                    "credit_balance_exhausted",
                    "insufficient_quota",
                    "invalid_api_key",
                ):
                    return jsonify({
                        "success": False,
                        "error": last_error_msg,
                        "errorCode": last_error_code,
                        "httpStatus": last_status,
                        "provider": "openai",
                        "prompt": prompt,
                    })
            except Exception as err:
                last_error_code = "request_exception"
                last_error_msg = str(err)

    # Tier 2: Text-to-Image Generation using gpt-image-2 / gpt-image-2.6-sunburst / gpt-image-1.5
    for model in IMAGE_MODELS:
        try:
            resp = requests.post(
                "https://api.openai.com/v1/images/generations",
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {OPENAI_API_KEY}",
                },
                json={
                    "model": model,
                    "prompt": prompt[:3900],
                    "n": 1,
                    "size": size,
                    "quality": quality,
                },
                timeout=140,
            )
            if resp.ok:
                data = resp.json()
                item = (data.get("data") or [{}])[0]
                if item.get("b64_json"):
                    supabase_url = None
                    uploaded_key = ""
                    try:
                        raw_png = base64.b64decode(item["b64_json"])
                        ok_sb, uploaded_url, obj_key, _err = upload_image_bytes(
                            raw_png,
                            _openai_output_key(),
                            "image/png",
                        )
                        if ok_sb:
                            supabase_url = uploaded_url
                            uploaded_key = obj_key or ""
                    except Exception:
                        pass
                    return jsonify({
                        "success": True,
                        "imageUrl": f"data:image/png;base64,{item['b64_json']}",
                        "supabaseUrl": supabase_url,
                        "objectKey": uploaded_key,
                        "prompt": prompt,
                        "provider": f"openai-{model}",
                        "model": model,
                        "usedReferenceImage": False,
                    })
                if item.get("url"):
                    return jsonify({
                        "success": True,
                        "imageUrl": item["url"],
                        "prompt": prompt,
                        "provider": f"openai-{model}",
                        "model": model,
                        "usedReferenceImage": False,
                    })
            last_status = resp.status_code
            last_error_code, last_error_msg = _parse_openai_error(resp)
            if resp.status_code in (401, 429) or last_error_code in (
                "credit_balance_exhausted",
                "insufficient_quota",
                "invalid_api_key",
            ):
                return jsonify({
                    "success": False,
                    "error": last_error_msg,
                    "errorCode": last_error_code,
                    "httpStatus": last_status,
                    "provider": "openai",
                    "prompt": prompt,
                })
        except Exception as err:
            last_error_code = "request_exception"
            last_error_msg = str(err)

    return jsonify({
        "success": False,
        "error": last_error_msg or "OpenAI image generation failed",
        "errorCode": last_error_code or "generation_failed",
        "httpStatus": last_status,
        "provider": "openai",
        "prompt": prompt,
    })


@app.route("/api/openai/vision", methods=["POST"])
def api_openai_vision():
    body = request.get_json(silent=True) or {}
    image_url = (body.get("imageUrl") or "").strip()
    if not image_url:
        return jsonify({"success": False, "description": ""})

    if image_url.startswith("data:image/svg+xml") or image_url.endswith(".svg"):
        desc = (
            "RAMRAJ COTTON festive commercial advertisement: prominent golden 'RAMRAJ COTTON' brand typography "
            "logo at the top, traditional South Indian festive menswear featuring pristine white silk dhoti with "
            "an ornate golden zari border (veshti) paired with a matching crisp silk kurta shirt, festive auspicious "
            "maroon and gold background accents, elegant commercial advertising photography."
        )
        return jsonify({"success": True, "description": desc})

    try:
        resp = requests.post(
            "https://api.openai.com/v1/chat/completions",
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {OPENAI_API_KEY}",
            },
            json={
                "model": "gpt-4o-mini",
                "messages": [
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "text",
                                "text": (
                                    "You are an expert art director analyzing this brand advertisement artwork for commercial "
                                    "OOH billboard and print production. Describe brand identity, products featured, color palette, "
                                    "and visual composition in 2-3 vivid sentences so an AI generator can preserve the exact design."
                                ),
                            },
                            {"type": "image_url", "image_url": {"url": image_url}},
                        ],
                    }
                ],
                "max_tokens": 280,
            },
            timeout=12,
        )
        if resp.ok:
            data = resp.json()
            desc = (
                ((data.get("choices") or [{}])[0].get("message") or {}).get("content") or ""
            ).strip()
            if desc:
                return jsonify({"success": True, "description": desc})
        return jsonify({"success": False, "description": ""})
    except Exception:
        return jsonify({"success": False, "description": ""})


@app.route("/api/proxy-image", methods=["GET"])
def api_proxy_image():
    target = (request.args.get("url") or "").strip()
    if not target:
        return jsonify({"error": "Missing url parameter"}), 400
    parsed = urlparse(target)
    if parsed.scheme != "https" or parsed.hostname != "image.pollinations.ai":
        return jsonify({"error": "Disallowed proxy host"}), 403
    try:
        resp = requests.get(target, timeout=8)
        if not resp.ok:
            return jsonify({"error": f"Upstream HTTP {resp.status_code}"}), 502
        content_type = resp.headers.get("Content-Type", "image/jpeg")
        return Response(
            resp.content,
            status=200,
            content_type=content_type,
            headers={"Access-Control-Allow-Origin": "*", "Cache-Control": "no-store"},
        )
    except Exception as err:
        return jsonify({"error": str(err)}), 504


def _decode_media_input(file_data: str):
    """Convert base64 data URI, utf8 SVG URI, or HTTP image URL into (bytes, content_type, ext)."""
    if not file_data or not isinstance(file_data, str):
        return None, None, None
    s = file_data.strip()
    ext_map = {
        "image/jpeg": "jpg",
        "image/jpg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif",
        "image/svg+xml": "svg",
        "application/pdf": "pdf",
    }

    if s.startswith("data:"):
        b64_match = re.match(r"^data:([^;,]+);base64,(.+)$", s, re.IGNORECASE | re.DOTALL)
        if b64_match:
            mime = b64_match.group(1).lower()
            raw = base64.b64decode(b64_match.group(2))
            return raw, mime, ext_map.get(mime, "bin")
        utf8_match = re.match(r"^data:image/svg\+xml(?:;charset=[^,;]+)?;utf8,(.+)$", s, re.IGNORECASE | re.DOTALL)
        if utf8_match:
            from urllib.parse import unquote
            svg_text = unquote(utf8_match.group(1))
            return svg_text.encode("utf-8"), "image/svg+xml", "svg"
        return None, None, None

    parsed = urlparse(s)
    if parsed.scheme in ("http", "https"):
        resp = requests.get(s, timeout=15)
        if resp.ok:
            ct = (resp.headers.get("Content-Type") or "application/octet-stream").split(";")[0].strip().lower()
            return resp.content, ct, ext_map.get(ct, "jpg")

    return None, None, None


def _save_local_media(raw_bytes: bytes, object_key: str) -> str:
    clean_key = re.sub(r"[^a-zA-Z0-9/._-]", "_", object_key.lstrip("/"))
    media_root = os.path.realpath(MEDIA_DIR)
    os.makedirs(media_root, exist_ok=True)
    target = os.path.realpath(os.path.join(media_root, clean_key))
    if not target.startswith(media_root + os.sep):
        raise ValueError("Invalid media path")
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, "wb") as f:
        f.write(raw_bytes)
    return f"/media/{clean_key}"


@app.route("/media/<path:filename>")
def serve_media(filename):
    clean_key = (filename or "").replace("\\", "/").lstrip("/")
    if not clean_key:
        return ("", 404)
    media_root = os.path.realpath(MEDIA_DIR)
    try:
        os.makedirs(media_root, exist_ok=True)
    except OSError:
        pass
    target = os.path.realpath(os.path.join(media_root, clean_key))
    if not target.startswith(media_root + os.sep):
        return ("", 404)
    if os.path.isfile(target):
        return send_from_directory(MEDIA_DIR, filename)

    encoded_key = quote(clean_key, safe="/")
    upstreams = [
        f"{SUPABASE_PUBLIC_BASE}/{encoded_key}",
        f"{SUPABASE_PUBLIC_BASE}/images/{encoded_key}",
    ]
    try:
        b_parsed = urlparse(BOARD_SITE_URL)
        r_parsed = urlparse(f"http://{request.host or ''}")
        loopback = {"127.0.0.1", "localhost", "::1"}
        board_is_loopback = (b_parsed.hostname or "").lower() in loopback
        same_host = b_parsed.netloc.lower() == r_parsed.netloc.lower() or (
            board_is_loopback
            and (r_parsed.hostname or "").lower() in loopback
            and (b_parsed.port or 80) == (r_parsed.port or 80)
        )
        if BOARD_SITE_URL and not same_host and not (_IS_SERVERLESS and board_is_loopback):
            upstreams.append(f"{BOARD_SITE_URL.rstrip('/')}/media/{encoded_key}")
    except Exception:
        pass

    for upstream in upstreams:
        try:
            resp = requests.get(upstream, timeout=5)
            if resp.ok and resp.content:
                try:
                    _save_local_media(resp.content, clean_key)
                except Exception:
                    pass
                return Response(
                    resp.content,
                    status=200,
                    content_type=resp.headers.get("Content-Type", "image/jpeg"),
                    headers={"Cache-Control": "public, max-age=3600"},
                )
        except Exception:
            continue
    return ("", 404)


@app.route("/api/supabase/status", methods=["GET"])
@app.route("/api/storage/status", methods=["GET"])
def api_supabase_status():
    connected, _info, latency_ms, err = check_bucket_health()
    return jsonify({
        "success": connected,
        "connected": connected,
        "provider": "supabase",
        "bucket": SUPABASE_BUCKET,
        "publicUrl": SUPABASE_PUBLIC_BASE,
        "latencyMs": latency_ms,
        "error": err,
        **db_health(),
    })


@app.route("/api/supabase/images", methods=["GET"])
@app.route("/api/storage/images", methods=["GET"])
def api_supabase_images():
    role = normalize_role(request.args.get("role", "")) or (request.args.get("role", "").strip().lower())
    campaign_id = (request.args.get("campaignId", "") or "").strip()
    slot1_file = (request.args.get("slot1File", "") or "").strip()
    slot2_file = (request.args.get("slot2File", "") or "").strip()
    refresh = (request.args.get("refresh", "") or "").strip().lower() in ("1", "true", "yes")

    data = list_image_objects(force_refresh=refresh)
    by_fn = data.get("byFilename") or {}
    by_cr = data.get("byCampaignRole") or {}
    by_role = data.get("byRole") or {}

    def _resolve(slot_num: str, fn_hint: str) -> str:
        if fn_hint and by_fn.get(fn_hint):
            return by_fn[fn_hint]
        if campaign_id and role:
            cr_url = (by_cr.get(campaign_id) or {}).get(role, {}).get(slot_num)
            if cr_url:
                return cr_url
        if role:
            r_url = (by_role.get(role) or {}).get(slot_num)
            if r_url:
                return r_url
        return ""

    return jsonify({
        **data,
        "resolved": {
            "space1Image": _resolve("1", slot1_file),
            "space2Image": _resolve("2", slot2_file),
            "creativeUrl": (data.get("byCampaignCreative") or {}).get(campaign_id, "") if campaign_id else "",
            "dailyAudit": (data.get("byCampaignDailyAudit") or {}).get(campaign_id, {}) if campaign_id else {},
        },
    })


_IOT_BOX_CACHE: dict[str, tuple[float, dict[str, Any]]] = {}
_IOT_BOX_TTL = 8.0
_IMAGE_EXTS = (".jpg", ".jpeg", ".png", ".webp", ".gif")


def _list_storage_folder_images(prefix: str, folder_label: str) -> list[dict[str, Any]]:
    clean_prefix = (prefix or "").strip("/")
    try:
        resp = _get_session().post(
            f"{SUPABASE_URL}/storage/v1/object/list/{quote(SUPABASE_BUCKET, safe='')}",
            json={
                "prefix": clean_prefix,
                "limit": 200,
                "offset": 0,
                "sortBy": {"column": "updated_at", "order": "desc"},
            },
            headers=_auth_headers({"Content-Type": "application/json"}),
            timeout=12,
        )
        if not resp.ok:
            return []
        rows = resp.json()
        if not isinstance(rows, list):
            return []
        out: list[dict[str, Any]] = []
        for row in rows:
            if not isinstance(row, dict):
                continue
            name = str(row.get("name") or "").strip("/")
            if not name or row.get("id") is None:
                continue
            lower_name = name.lower()
            if not any(lower_name.endswith(ext) for ext in _IMAGE_EXTS):
                continue
            full_path = f"{clean_prefix}/{name}" if clean_prefix else name
            ts = str(row.get("updated_at") or row.get("created_at") or "")
            meta = row.get("metadata") if isinstance(row.get("metadata"), dict) else {}
            out.append({
                "name": name,
                "path": full_path,
                "folder": folder_label,
                "url": f"{SUPABASE_PUBLIC_BASE}/{quote(full_path, safe='/')}",
                "updatedAt": ts,
                "size": meta.get("size") or 0,
            })
        out.sort(key=lambda x: (x.get("updatedAt") or "", x.get("name") or ""), reverse=True)
        return out
    except Exception:
        return []


def list_iot_box_images(device_id: str = "RZMT001", force_refresh: bool = False) -> dict[str, Any]:
    safe_dev = re.sub(r"[^A-Za-z0-9._-]", "", (device_id or "RZMT001").strip()) or "RZMT001"
    now = time.time()
    if not force_refresh:
        with _CACHE_LOCK:
            cached = _IOT_BOX_CACHE.get(safe_dev)
            if cached and (now - cached[0]) < _IOT_BOX_TTL:
                return cached[1]

    folders = (
        ("qr_activation", f"{safe_dev}/qr_activation"),
        ("morning", f"{safe_dev}/morning"),
        ("evening", f"{safe_dev}/evening"),
    )
    results: dict[str, list[dict[str, Any]]] = {"qr_activation": [], "morning": [], "evening": []}
    with ThreadPoolExecutor(max_workers=3) as ex:
        futs = {label: ex.submit(_list_storage_folder_images, pfx, label) for label, pfx in folders}
        for label, fut in futs.items():
            try:
                results[label] = fut.result(timeout=14) or []
            except Exception:
                results[label] = []

    qr_imgs = results["qr_activation"]
    morning_imgs = results["morning"]
    evening_imgs = results["evening"]
    all_imgs = sorted(
        qr_imgs + morning_imgs + evening_imgs,
        key=lambda x: (x.get("updatedAt") or "", x.get("name") or ""),
        reverse=True,
    )
    payload: dict[str, Any] = {
        "success": True,
        "deviceId": safe_dev,
        "bucket": SUPABASE_BUCKET,
        "storagePrefix": safe_dev,
        "latestQrImage": qr_imgs[0] if qr_imgs else None,
        "latestMorningImage": morning_imgs[0] if morning_imgs else None,
        "latestEveningImage": evening_imgs[0] if evening_imgs else None,
        "latestImage": (qr_imgs[0] if qr_imgs else (all_imgs[0] if all_imgs else None)),
        "qrActivation": qr_imgs[:40],
        "morning": morning_imgs[:40],
        "evening": evening_imgs[:40],
        "all": all_imgs[:60],
        "counts": {
            "qrActivation": len(qr_imgs),
            "morning": len(morning_imgs),
            "evening": len(evening_imgs),
            "total": len(all_imgs),
        },
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
    }
    with _CACHE_LOCK:
        _IOT_BOX_CACHE[safe_dev] = (now, payload)
    return payload


@app.route("/api/supabase/iot-box-images", methods=["GET"])
@app.route("/api/storage/iot-box-images", methods=["GET"])
def api_supabase_iot_box_images():
    device_id = (request.args.get("deviceId") or request.args.get("device_id") or "RZMT001").strip() or "RZMT001"
    refresh = (request.args.get("refresh") or "").strip().lower() in ("1", "true", "yes")
    try:
        return jsonify(list_iot_box_images(device_id=device_id, force_refresh=refresh))
    except Exception as err:
        return jsonify({"success": False, "deviceId": device_id, "error": str(err)}), 500


@app.route("/api/supabase/upload", methods=["POST"])
@app.route("/api/storage/upload", methods=["POST"])
def api_supabase_upload():
    body = request.get_json(silent=True) or {}
    file_data = body.get("fileDataOrUrl") or ""
    folder = re.sub(r"[^a-zA-Z0-9/_-]", "_", (body.get("folder") or "taaraa_os/uploads").strip()).strip("/")
    raw_name = (body.get("fileName") or body.get("publicId") or "media").strip()
    safe_base = re.sub(r"[^a-zA-Z0-9._-]", "_", os.path.splitext(raw_name)[0])[:64] or "media"

    if not file_data:
        return jsonify({"success": False, "isSupabase": False, "error": "Missing fileDataOrUrl"}), 400

    if isinstance(file_data, str) and is_supabase_url(file_data):
        obj_key = ""
        marker = f"/{SUPABASE_BUCKET}/"
        if marker in file_data:
            obj_key = file_data.split(marker, 1)[1]
        return jsonify({
            "success": True,
            "url": file_data,
            "objectKey": obj_key,
            "provider": "supabase",
            "isSupabase": True,
        })

    try:
        raw_bytes, mime_type, ext = _decode_media_input(file_data)
        if not raw_bytes:
            return jsonify({"success": False, "url": file_data, "isSupabase": False, "error": "Unsupported media format"}), 400

        unique_pid = f"{safe_base}_{int(time.time() * 1000)}"
        object_key = f"{folder}/{unique_pid}.{ext}"
        ok, public_url, final_key, err_msg = upload_image_bytes(raw_bytes, object_key, mime_type)
        if ok:
            return jsonify({
                "success": True,
                "url": public_url,
                "objectKey": final_key,
                "provider": "supabase",
                "isSupabase": True,
            })
        local_url = _save_local_media(raw_bytes, object_key)
        return jsonify({
            "success": True,
            "url": local_url,
            "objectKey": object_key,
            "provider": "local",
            "isSupabase": False,
            "fallbackLocal": True,
            "supabaseError": err_msg,
        })
    except Exception as err:
        return jsonify({
            "success": False,
            "url": file_data,
            "isSupabase": False,
            "error": str(err),
        }), 500


@app.route("/api/db/campaign-creative", methods=["POST"])
def api_db_campaign_creative():
    body = request.get_json(silent=True) or {}
    campaign_id = (body.get("campaignId") or "").strip()
    file_data = body.get("fileDataOrUrl") or body.get("imageUrl") or ""
    raw_name = (body.get("fileName") or "creative").strip()
    brand_name = (body.get("brandName") or "").strip()
    campaign_name = (body.get("campaignName") or "").strip()
    job_code = (body.get("jobCode") or "").strip()
    file_size = (body.get("fileSize") or "").strip()

    if not campaign_id:
        return jsonify({"success": False, "error": "campaignId is required"}), 400
    if not file_data:
        return jsonify({"success": False, "error": "fileDataOrUrl is required"}), 400

    safe_cid = re.sub(r"[^a-zA-Z0-9._-]", "_", campaign_id) or "campaign"
    safe_base = re.sub(r"[^a-zA-Z0-9._-]", "_", os.path.splitext(raw_name)[0])[:64] or "creative"

    final_url = ""
    obj_key = ""
    provider = "supabase"
    is_sb = False
    fallback_local = False
    sb_error = None

    try:
        if isinstance(file_data, str) and is_supabase_url(file_data):
            final_url = file_data
            marker = f"/{SUPABASE_BUCKET}/"
            if marker in file_data:
                obj_key = file_data.split(marker, 1)[1]
            is_sb = True
        else:
            raw_bytes, mime_type, ext = _decode_media_input(file_data)
            if not raw_bytes:
                return jsonify({"success": False, "isSupabase": False, "error": "Unsupported media format"}), 400

            unique_pid = f"{safe_base}_{int(time.time() * 1000)}"
            object_key = f"taaraa_os/campaigns/{safe_cid}/creative/{unique_pid}.{ext}"
            ok, public_url, final_key, err_msg = upload_image_bytes(raw_bytes, object_key, mime_type)
            if ok and public_url:
                final_url = public_url
                obj_key = final_key
                is_sb = True
            else:
                final_url = _save_local_media(raw_bytes, object_key)
                obj_key = object_key
                provider = "local"
                is_sb = False
                fallback_local = True
                sb_error = err_msg

        saved = save_campaign_creative_record(
            campaign_id=campaign_id,
            image_url=final_url,
            file_name=raw_name,
            object_key=obj_key,
            brand_name=brand_name,
            campaign_name=campaign_name,
            job_code=job_code,
            is_supabase=is_sb,
            file_size=file_size,
        )
        return jsonify({
            "success": True,
            "url": final_url,
            "supabaseUrl": final_url if is_sb else None,
            "objectKey": obj_key,
            "provider": provider,
            "isSupabase": is_sb,
            "campaignId": saved["campaignId"],
            "jobCode": saved["jobCode"],
            "fileName": saved["fileName"],
            "uploadedAt": saved["uploadedAt"],
            "boardWorkflowEntry": saved["boardWorkflowEntry"],
            "brandCreativeEntry": saved["brandCreativeEntry"],
            "fallbackLocal": fallback_local,
            **({"supabaseError": sb_error} if sb_error else {}),
        })
    except Exception as err:
        return jsonify({
            "success": False,
            "isSupabase": is_sb,
            "url": final_url or None,
            "error": str(err),
        }), 500


@app.route("/api/db/ibox", methods=["GET"])
def api_db_ibox():
    try:
        campaign_id = (request.args.get("campaignId", "") or "").strip()
        refresh = (request.args.get("refresh", "") or "").strip().lower() in ("1", "true", "yes")
        feeds = load_ibox_feeds(force_refresh=refresh)
        return jsonify({
            "success": True,
            "iboxFeeds": feeds,
            "ibox": feeds.get(campaign_id) if campaign_id else None,
        })
    except Exception as err:
        return jsonify({"success": False, "iboxFeeds": {}, "error": str(err)}), 500


_IMAGE_SLOT_TITLES = {
    1: "Morning Daylight View",
    2: "Evening Spotlight View",
    3: "Morning Field View",
    4: "Evening Field View",
}


def _slot_metadata(slot_num: int) -> dict:
    sn = slot_num if slot_num in DAILY_SLOT_KEYS else 1
    return {
        "slot": sn,
        "slotKey": DAILY_SLOT_KEYS[sn],
        "title": _IMAGE_SLOT_TITLES.get(sn, f"Slot {sn}"),
    }


def _verify_image_request_auth() -> bool:
    expected = IMAGE_REQUEST_API_KEY
    if not expected:
        return True
    token = (request.headers.get("X-API-Key") or "").strip()
    if not token:
        auth_hdr = (request.headers.get("Authorization") or "").strip()
        if auth_hdr.lower().startswith("bearer "):
            token = auth_hdr[7:].strip()
    if not token:
        token = (request.args.get("api_key") or "").strip()
    if not token and request.form:
        token = (request.form.get("apiKey") or request.form.get("api_key") or "").strip()
    if not token:
        j = request.get_json(silent=True)
        if isinstance(j, dict):
            token = str(j.get("apiKey") or j.get("api_key") or "").strip()
    if not token:
        return False
    return hmac.compare_digest(token, expected)


def _load_image_sender_config() -> dict:
    cfg = read_json_record("image_sender_config.json", default={}, force_refresh=False)
    sender_url = ""
    updated_at = None
    if isinstance(cfg, dict):
        sender_url = str(cfg.get("senderUrl") or "").strip()
        updated_at = cfg.get("updatedAt")
    if not sender_url:
        sender_url = IMAGE_SENDER_WEBHOOK_URL
    return {"senderUrl": sender_url, "updatedAt": updated_at}


def _save_image_sender_config(sender_url: str) -> dict:
    clean_url = (sender_url or "").strip()
    if clean_url and not (clean_url.startswith("http://") or clean_url.startswith("https://")):
        raise ValueError("senderUrl must start with http:// or https://")
    doc = {"senderUrl": clean_url, "updatedAt": datetime.now(timezone.utc).isoformat()}
    with _LOCK:
        _parallel_write_json([
            ("records/image_sender_config.json", doc),
            ("json_db/image_sender_config.json", doc),
        ])
    return doc


def _load_image_requests(force_refresh: bool = False) -> list:
    rec = read_json_record("image_requests.json", default=[], force_refresh=force_refresh)
    if isinstance(rec, list):
        return rec
    jdb = read_bucket_json("json_db/image_requests.json", default=[], force_refresh=force_refresh)
    return jdb if isinstance(jdb, list) else []


def _save_image_requests(items: list) -> None:
    trimmed = [x for x in (items or []) if isinstance(x, dict)][:100]
    _parallel_write_json([
        ("records/image_requests.json", trimmed),
        ("json_db/image_requests.json", trimmed),
    ])


def _next_open_daily_slot(campaign_id: str, day_num: int, already_taken: set[int] | None = None) -> int:
    taken = set(already_taken or ())
    try:
        feeds = load_ibox_feeds(force_refresh=False)
        day_doc = ((feeds.get(campaign_id) or {}).get("days") or {}).get(str(day_num)) or {}
        for sn, sk in DAILY_SLOT_KEYS.items():
            val = day_doc.get(sk) or (day_doc.get("slots") or {}).get(str(sn))
            if val and not str(val).startswith("data:image/svg+xml"):
                taken.add(sn)
    except Exception:
        pass
    for sn in (1, 2, 3, 4):
        if sn not in taken:
            return sn
    return 1


def _resolve_incoming_image_payload(raw_or_str, mime_hint: str = ""):
    if isinstance(raw_or_str, bytes):
        ext_map = {
            "image/jpeg": "jpg",
            "image/jpg": "jpg",
            "image/png": "png",
            "image/webp": "webp",
            "image/gif": "gif",
            "image/svg+xml": "svg",
        }
        m = (mime_hint or "image/jpeg").split(";")[0].strip().lower()
        return raw_or_str, m, ext_map.get(m, "jpg"), False
    if not isinstance(raw_or_str, str) or not raw_or_str.strip():
        return None, None, None, False
    val = raw_or_str.strip()
    if is_supabase_url(val):
        return val, "image/jpeg", "jpg", True
    if not val.startswith("data:") and not val.startswith("http://") and not val.startswith("https://"):
        val = f"data:{mime_hint or 'image/png'};base64,{val}"
    raw_bytes, mime_type, ext = _decode_media_input(val)
    if not raw_bytes:
        return None, None, None, False
    return raw_bytes, mime_type, ext, False


def _ingest_incoming_daily_images(
    campaign_id: str,
    day_num: int,
    items_to_store: list,
    *,
    request_id: str = "",
    job_code: str = "",
    brand_name: str = "",
    campaign_name: str = "",
    asset_code: str = "",
    location: str = "",
) -> dict:
    safe_cid = re.sub(r"[^a-zA-Z0-9._-]", "_", campaign_id) or "campaign"
    stored = []
    last_saved = {}

    for slot_num, slot_key, raw_or_str, mime_hint in items_to_store:
        resolved, mime_type, ext, already_sb = _resolve_incoming_image_payload(raw_or_str, mime_hint=mime_hint)
        if not resolved:
            continue
        fallback_local = False
        sb_error = None
        if already_sb:
            final_url = resolved
            obj_key = final_url.split(f"/{SUPABASE_BUCKET}/", 1)[1] if f"/{SUPABASE_BUCKET}/" in final_url else ""
            is_sb = True
        else:
            object_key = f"taaraa_os/campaigns/{safe_cid}/daily_audit/day{day_num:02d}_slot{slot_num}_{int(time.time() * 1000)}.{ext or 'jpg'}"
            ok, public_url, final_key, err_msg = upload_image_bytes(resolved, object_key, mime_type or "image/jpeg")
            if ok and public_url:
                final_url = public_url
                obj_key = final_key
                is_sb = True
            else:
                final_url = _save_local_media(resolved, object_key)
                obj_key = object_key
                is_sb = False
                fallback_local = True
                sb_error = err_msg

        last_saved = save_campaign_daily_proof(
            campaign_id=campaign_id,
            day=day_num,
            slot_key=slot_key,
            image_url=final_url,
            slot=slot_num,
            object_key=obj_key,
            job_code=job_code,
            brand_name=brand_name,
            campaign_name=campaign_name,
            asset_code=asset_code,
            location=location,
            is_supabase=is_sb,
        )
        stored.append({
            "slot": slot_num,
            "slotKey": slot_key,
            "url": final_url,
            "objectKey": obj_key,
            "isSupabase": is_sb,
            "fallbackLocal": fallback_local,
            **({"supabaseError": sb_error} if sb_error else {}),
        })

    if not stored:
        raise ValueError("No valid image payloads were found to store.")

    updated_req = None
    now_iso = datetime.now(timezone.utc).isoformat()
    with _LOCK:
        reqs = _load_image_requests(force_refresh=True)
        for idx, r in enumerate(reqs):
            match_by_id = bool(request_id and r.get("requestId") == request_id)
            match_by_cmp = bool(
                not request_id
                and r.get("campaignId") == campaign_id
                and int(r.get("day") or 1) == day_num
                and r.get("status") in ("pending", "dispatched", "partial")
            )
            if match_by_id or match_by_cmp:
                rec = dict(r)
                rec_slots = dict(rec.get("receivedSlots") or {})
                for st_item in stored:
                    rec_slots[str(st_item["slot"])] = st_item["url"]
                rec["receivedSlots"] = rec_slots
                wanted = {str(s) for s in (rec.get("requestedSlots") or [1, 2, 3, 4])}
                rec["status"] = "fulfilled" if wanted.issubset(set(rec_slots.keys())) else "partial"
                rec["fulfilledAt"] = now_iso if rec["status"] == "fulfilled" else rec.get("fulfilledAt")
                rec["updatedAt"] = now_iso
                reqs[idx] = rec
                updated_req = rec
                break
        if updated_req is not None:
            _save_image_requests(reqs)

    try:
        append_workflow_event({
            "eventType": "DAILY_IMAGE_RECEIVED",
            "campaignId": campaign_id,
            "jobCode": last_saved.get("jobCode") or job_code,
            "brand": brand_name,
            "details": {
                "requestId": request_id,
                "day": day_num,
                "slots": [s["slotKey"] for s in stored],
                "storedCount": len(stored),
            },
        })
    except Exception:
        pass

    return {
        "stored": stored,
        "ibox": last_saved.get("ibox"),
        "boardWorkflowEntry": last_saved.get("boardWorkflowEntry"),
        "requestRecord": updated_req,
    }


def _extract_images_from_payload(payload: dict, campaign_id: str, day_num: int, requested_slots: list[int] | None = None) -> list:
    items_by_slot: dict[int, tuple[int, str, object, str]] = {}

    def _put_slot(sn: int, img_val, mime_h: str = "") -> None:
        if not img_val or sn in items_by_slot:
            return
        sn_norm, sk_norm = _normalize_daily_slot(slot=sn)
        items_by_slot[sn_norm] = (sn_norm, sk_norm, img_val, mime_h or "")

    def _key_to_slot(raw_k) -> int | None:
        ks = str(raw_k or "").strip()
        kl = ks.lower().replace("-", "").replace("_", "")
        if ks in ("1", "2", "3", "4"):
            return int(ks)
        if ks in DAILY_SLOT_NUMS:
            return DAILY_SLOT_NUMS[ks]
        alias_map = {
            "iboxmorning": 1, "box1": 1, "slot1": 1, "image1": 1,
            "iboxevening": 2, "box2": 2, "slot2": 2, "image2": 2,
            "proofrunnermorning": 3, "box3": 3, "slot3": 3, "image3": 3,
            "proofrunnerevening": 4, "box4": 4, "slot4": 4, "image4": 4,
        }
        return alias_map.get(kl)

    def _read_dict_boxes(box_dict: dict) -> None:
        for k, v in box_dict.items():
            if not v:
                continue
            sn = _key_to_slot(k)
            if sn is None:
                continue
            if isinstance(v, dict):
                iv = v.get("imageUrl") or v.get("imageBase64") or v.get("imageDataUrl") or v.get("fileDataOrUrl") or v.get("url")
                mh = v.get("contentType") or v.get("mimeType") or ""
            else:
                iv, mh = v, ""
            _put_slot(sn, iv, mh)

    # 1. iboxImages & ibox objects
    for obj_key in ("iboxImages", "ibox"):
        sub = payload.get(obj_key)
        if isinstance(sub, dict):
            _read_dict_boxes(sub)

    # 2. Top-level 4-box keys
    _read_dict_boxes({
        k: payload[k]
        for k in (
            "iboxMorning", "ibox_morning", "box1", "image1",
            "iboxEvening", "ibox_evening", "box2", "image2",
            "proofRunnerMorning", "proof_runner_morning", "box3", "image3",
            "proofRunnerEvening", "proof_runner_evening", "box4", "image4",
        )
        if k in payload and payload[k]
    })

    # 3. boxes list ([{slot|box, key|slotKey, imageUrl|url}])
    boxes_list = payload.get("boxes")
    if isinstance(boxes_list, list):
        for entry in boxes_list:
            if not isinstance(entry, dict):
                continue
            iv = entry.get("imageUrl") or entry.get("imageBase64") or entry.get("imageDataUrl") or entry.get("fileDataOrUrl") or entry.get("url")
            if not iv:
                continue
            sn = _key_to_slot(entry.get("slot") or entry.get("box") or entry.get("key") or entry.get("slotKey"))
            if sn is None:
                sn = _next_open_daily_slot(campaign_id, day_num, set(items_by_slot.keys()))
            _put_slot(sn, iv, entry.get("contentType") or entry.get("mimeType") or "")

    # 4. images dict or list
    images_obj = payload.get("images")
    if isinstance(images_obj, dict):
        _read_dict_boxes(images_obj)
    elif isinstance(images_obj, list):
        for entry in images_obj:
            if isinstance(entry, str):
                sn = _next_open_daily_slot(campaign_id, day_num, set(items_by_slot.keys()))
                _put_slot(sn, entry, "")
            elif isinstance(entry, dict):
                iv = entry.get("imageUrl") or entry.get("imageBase64") or entry.get("imageDataUrl") or entry.get("fileDataOrUrl") or entry.get("url") or entry.get("data")
                if not iv:
                    continue
                sn = _key_to_slot(entry.get("slot") or entry.get("box") or entry.get("slotKey") or entry.get("key"))
                if sn is None:
                    sn = _next_open_daily_slot(campaign_id, day_num, set(items_by_slot.keys()))
                _put_slot(sn, iv, entry.get("contentType") or entry.get("mimeType") or "")

    # 5. Single imageUrl / imageBase64 / fileDataOrUrl fallback
    if not items_by_slot:
        single_val = payload.get("imageUrl") or payload.get("imageBase64") or payload.get("imageDataUrl") or payload.get("fileDataOrUrl") or payload.get("url") or payload.get("image")
        if single_val:
            raw_slot = payload.get("slot")
            raw_sk = payload.get("slotKey")
            if (raw_slot is not None and str(raw_slot).lower() != "all") or (raw_sk and str(raw_sk).lower() != "all"):
                sn, _ = _normalize_daily_slot(slot=raw_slot, slot_key=raw_sk)
            elif requested_slots and len(requested_slots) == 1:
                sn = requested_slots[0]
            else:
                sn = _next_open_daily_slot(campaign_id, day_num, set(items_by_slot.keys()))
            _put_slot(sn, single_val, payload.get("contentType") or payload.get("mimeType") or "")

    items = [items_by_slot[k] for k in sorted(items_by_slot.keys())]
    if requested_slots and len(requested_slots) == 1 and items:
        wanted = requested_slots[0]
        exact = [it for it in items if it[0] == wanted]
        if exact:
            return exact
        sn_w, sk_w = _normalize_daily_slot(slot=wanted)
        return [(sn_w, sk_w, items[0][2], items[0][3])]
    return items


@app.route("/api/image-requests/config", methods=["GET", "POST"])
def api_image_request_config():
    try:
        base_host = request.host_url.rstrip("/")
        if request.method == "POST":
            body = request.get_json(silent=True) or {}
            saved = _save_image_sender_config(body.get("senderUrl") or "")
            return jsonify({
                "success": True,
                "senderUrl": saved["senderUrl"],
                "configured": bool(saved["senderUrl"]),
                "headerName": "X-API-Key",
                "apiKey": IMAGE_REQUEST_API_KEY,
                "receiveUrl": f"{base_host}/api/image-requests/receive",
                "pendingUrl": f"{base_host}/api/image-requests/pending",
                "updatedAt": saved.get("updatedAt"),
            })
        cfg = _load_image_sender_config()
        return jsonify({
            "success": True,
            "senderUrl": cfg["senderUrl"],
            "configured": bool(cfg["senderUrl"]),
            "headerName": "X-API-Key",
            "apiKey": IMAGE_REQUEST_API_KEY,
            "receiveUrl": f"{base_host}/api/image-requests/receive",
            "pendingUrl": f"{base_host}/api/image-requests/pending",
            "updatedAt": cfg.get("updatedAt"),
        })
    except ValueError as verr:
        return jsonify({"success": False, "error": str(verr)}), 400
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/image-requests", methods=["GET", "POST"])
def api_image_requests():
    if request.method == "GET":
        try:
            cid = (request.args.get("campaignId") or "").strip()
            day_arg = (request.args.get("day") or "").strip()
            status_arg = (request.args.get("status") or "").strip().lower()
            refresh = (request.args.get("refresh") or "").strip().lower() in ("1", "true", "yes")
            items = _load_image_requests(force_refresh=refresh)
            if cid:
                items = [x for x in items if str(x.get("campaignId") or "") == cid]
            if day_arg:
                items = [x for x in items if str(x.get("day") or "") == day_arg]
            if status_arg:
                items = [x for x in items if str(x.get("status") or "").lower() == status_arg]
            return jsonify({"success": True, "count": len(items), "requests": items})
        except Exception as err:
            return jsonify({"success": False, "requests": [], "error": str(err)}), 500

    body = request.get_json(silent=True) or {}
    campaign_id = (body.get("campaignId") or "").strip() or "CMP-004"
    try:
        day_num = max(1, int(body.get("day") or 1))
    except Exception:
        day_num = 1
    raw_slot = body.get("slot")
    raw_slot_key = (body.get("slotKey") or "").strip()
    is_all = str(raw_slot or "").strip().lower() == "all" or raw_slot_key.lower() == "all" or (raw_slot is None and not raw_slot_key)
    if is_all:
        requested_slots = [1, 2, 3, 4]
        slot_key_val = "all"
    else:
        sn, sk = _normalize_daily_slot(slot=raw_slot, slot_key=raw_slot_key)
        requested_slots = [sn]
        slot_key_val = sk

    now_iso = datetime.now(timezone.utc).isoformat()
    request_id = f"REQ-{int(time.time() * 1000)}-{re.sub(r'[^a-zA-Z0-9]', '', campaign_id)[-4:] or 'CMP'}"
    base_host = request.host_url.rstrip("/")
    callback_url = f"{base_host}/api/image-requests/receive"
    pending_url = f"{base_host}/api/image-requests/pending"

    req_doc = {
        "requestId": request_id,
        "campaignId": campaign_id,
        "jobCode": (body.get("jobCode") or "").strip(),
        "brandName": (body.get("brandName") or "").strip(),
        "campaignName": (body.get("campaignName") or "").strip(),
        "assetCode": (body.get("assetCode") or "").strip(),
        "location": (body.get("location") or "").strip(),
        "referencePosterUrl": (body.get("referencePosterUrl") or "").strip(),
        "day": day_num,
        "slot": "all" if is_all else requested_slots[0],
        "slotKey": slot_key_val,
        "requestedSlots": requested_slots,
        "slotDetails": [_slot_metadata(s) for s in requested_slots],
        "receivedSlots": {},
        "status": "pending",
        "callbackUrl": callback_url,
        "pendingUrl": pending_url,
        "createdAt": now_iso,
        "updatedAt": now_iso,
    }

    with _LOCK:
        cur_reqs = _load_image_requests(force_refresh=True)
        _save_image_requests([req_doc] + cur_reqs)

    sender_url = (body.get("senderUrl") or _load_image_sender_config().get("senderUrl") or "").strip()
    sender_delivery = {"configured": bool(sender_url), "senderUrl": sender_url, "sent": False, "queued": True}
    sync_ingest = None

    if sender_url:
        outbound_payload = {
            "requestId": request_id,
            "campaignId": campaign_id,
            "jobCode": req_doc["jobCode"],
            "brandName": req_doc["brandName"],
            "campaignName": req_doc["campaignName"],
            "assetCode": req_doc["assetCode"],
            "location": req_doc["location"],
            "referencePosterUrl": req_doc["referencePosterUrl"],
            "day": day_num,
            "slot": req_doc["slot"],
            "slotKey": req_doc["slotKey"],
            "requestedSlots": req_doc["slotDetails"],
            "callbackUrl": callback_url,
            "authHeader": "X-API-Key",
            "apiKey": IMAGE_REQUEST_API_KEY,
            "deliver": False,
            "autoGenerate": bool(body.get("autoGenerate", True)),
        }
        try:
            resp = _get_session().post(
                sender_url,
                json=outbound_payload,
                headers={
                    "Content-Type": "application/json",
                    "X-API-Key": IMAGE_REQUEST_API_KEY,
                    "Authorization": f"Bearer {IMAGE_REQUEST_API_KEY}",
                    "X-Taaraa-Request-Id": request_id,
                    "X-Taaraa-Callback-Url": callback_url,
                },
                timeout=25,
            )
            sender_delivery["httpStatus"] = resp.status_code
            if resp.ok:
                sender_delivery["sent"] = True
                resp_json = {}
                try:
                    if "json" in (resp.headers.get("Content-Type") or "").lower() or resp.text.strip().startswith("{"):
                        resp_json = resp.json() or {}
                except Exception:
                    resp_json = {}

                inline_items = (
                    _extract_images_from_payload(resp_json, campaign_id, day_num, requested_slots=requested_slots)
                    if isinstance(resp_json, dict) and not resp_json.get("queued")
                    else []
                )
                if inline_items:
                    sync_ingest = _ingest_incoming_daily_images(
                        campaign_id,
                        day_num,
                        inline_items,
                        request_id=request_id,
                        job_code=req_doc["jobCode"],
                        brand_name=req_doc["brandName"],
                        campaign_name=req_doc["campaignName"],
                        asset_code=req_doc["assetCode"],
                        location=req_doc["location"],
                    )
                    if sync_ingest.get("requestRecord"):
                        req_doc = sync_ingest["requestRecord"]
                else:
                    with _LOCK:
                        reqs = _load_image_requests(force_refresh=True)
                        for idx, r in enumerate(reqs):
                            if r.get("requestId") == request_id:
                                reqs[idx] = {**r, "status": "dispatched", "senderHttpStatus": resp.status_code, "updatedAt": datetime.now(timezone.utc).isoformat()}
                                req_doc = reqs[idx]
                                break
                        _save_image_requests(reqs)
            else:
                err_txt = f"Sender HTTP {resp.status_code}: {resp.text[:160]}"
                sender_delivery["error"] = err_txt
                with _LOCK:
                    reqs = _load_image_requests(force_refresh=True)
                    for idx, r in enumerate(reqs):
                        if r.get("requestId") == request_id:
                            reqs[idx] = {**r, "senderError": err_txt, "updatedAt": datetime.now(timezone.utc).isoformat()}
                            req_doc = reqs[idx]
                            break
                    _save_image_requests(reqs)
        except Exception as send_err:
            err_txt = str(send_err)
            sender_delivery["error"] = err_txt
            with _LOCK:
                reqs = _load_image_requests(force_refresh=True)
                for idx, r in enumerate(reqs):
                    if r.get("requestId") == request_id:
                        reqs[idx] = {**r, "senderError": err_txt, "updatedAt": datetime.now(timezone.utc).isoformat()}
                        req_doc = reqs[idx]
                        break
                _save_image_requests(reqs)

    return jsonify({
        "success": True,
        "request": req_doc,
        "senderDelivery": sender_delivery,
        "stored": (sync_ingest or {}).get("stored") or [],
        "ibox": (sync_ingest or {}).get("ibox"),
        "boardWorkflowEntry": (sync_ingest or {}).get("boardWorkflowEntry"),
    })


@app.route("/api/image-requests/pending", methods=["GET"])
def api_image_requests_pending():
    if not _verify_image_request_auth():
        return jsonify({"success": False, "error": "Unauthorized: valid X-API-Key header required"}), 401
    reqs = _load_image_requests(force_refresh=True)
    pending = [r for r in reqs if str(r.get("status") or "").lower() in ("pending", "dispatched", "partial")]
    return jsonify({"success": True, "count": len(pending), "requests": pending})


@app.route("/api/image-requests/receive", methods=["POST"])
def api_image_requests_receive():
    if not _verify_image_request_auth():
        return jsonify({"success": False, "error": "Unauthorized: valid X-API-Key header required"}), 401

    try:
        is_multipart = bool(request.files) or ("multipart/form-data" in (request.content_type or "").lower())
        body = request.form.to_dict() if is_multipart else (request.get_json(silent=True) or {})
        request_id = str(body.get("requestId") or request.headers.get("X-Taaraa-Request-Id") or "").strip()

        req_record = None
        if request_id:
            for r in _load_image_requests(force_refresh=True):
                if r.get("requestId") == request_id:
                    req_record = r
                    break

        campaign_id = str(body.get("campaignId") or (req_record or {}).get("campaignId") or "").strip() or "CMP-004"
        try:
            day_num = max(1, int(body.get("day") or (req_record or {}).get("day") or 1))
        except Exception:
            day_num = 1
        job_code = str(body.get("jobCode") or (req_record or {}).get("jobCode") or "").strip()
        brand_name = str(body.get("brandName") or (req_record or {}).get("brandName") or "").strip()
        campaign_name = str(body.get("campaignName") or (req_record or {}).get("campaignName") or "").strip()
        asset_code = str(body.get("assetCode") or (req_record or {}).get("assetCode") or "").strip()
        location = str(body.get("location") or (req_record or {}).get("location") or "").strip()

        items_to_store = []
        if is_multipart and request.files:
            used_slots: set[int] = set()
            named_file_slots = {
                "slot1": 1, "box1": 1, "iboxmorning": 1,
                "slot2": 2, "box2": 2, "iboxevening": 2,
                "slot3": 3, "box3": 3, "proofrunnermorning": 3,
                "slot4": 4, "box4": 4, "proofrunnerevening": 4,
            }
            for field_name in request.files:
                for fs in request.files.getlist(field_name):
                    raw_b = fs.read()
                    if not raw_b:
                        continue
                    norm_fn = field_name.strip().lower().replace("_", "").replace("-", "")
                    if norm_fn in named_file_slots:
                        sn, sk = _normalize_daily_slot(slot=named_file_slots[norm_fn])
                    elif body.get("slot") or body.get("slotKey"):
                        sn, sk = _normalize_daily_slot(slot=body.get("slot"), slot_key=body.get("slotKey"))
                    else:
                        sn = _next_open_daily_slot(campaign_id, day_num, used_slots)
                        sn, sk = _normalize_daily_slot(slot=sn)
                    used_slots.add(sn)
                    items_to_store.append((sn, sk, raw_b, fs.mimetype or "image/jpeg"))
        else:
            req_slots = (req_record or {}).get("requestedSlots") if isinstance(req_record, dict) else None
            if not req_slots and (body.get("slot") not in (None, "", "all") or body.get("slotKey") not in (None, "", "all")):
                sn_req, _ = _normalize_daily_slot(slot=body.get("slot"), slot_key=body.get("slotKey"))
                req_slots = [sn_req]
            items_to_store = _extract_images_from_payload(body, campaign_id, day_num, requested_slots=req_slots)

        if not items_to_store:
            return jsonify({
                "success": False,
                "error": "Provide imageUrl, imageBase64, images (list/dict), or multipart file(s)",
            }), 400

        res = _ingest_incoming_daily_images(
            campaign_id,
            day_num,
            items_to_store,
            request_id=request_id,
            job_code=job_code,
            brand_name=brand_name,
            campaign_name=campaign_name,
            asset_code=asset_code,
            location=location,
        )
        return jsonify({
            "success": True,
            "requestId": request_id or ((res.get("requestRecord") or {}).get("requestId") or ""),
            "campaignId": campaign_id,
            "day": day_num,
            "storedCount": len(res["stored"]),
            "stored": res["stored"],
            "ibox": res.get("ibox"),
            "boardWorkflowEntry": res.get("boardWorkflowEntry"),
            "request": res.get("requestRecord"),
        })
    except ValueError as verr:
        return jsonify({"success": False, "error": str(verr)}), 400
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/daily-proof", methods=["POST"])
def api_db_daily_proof():
    body = request.get_json(silent=True) or {}
    campaign_id = (body.get("campaignId") or "").strip() or "CMP-004"
    try:
        day_num = max(1, int(body.get("day") or 1))
    except Exception:
        day_num = 1
    slot_num, slot_key = _normalize_daily_slot(slot=body.get("slot"), slot_key=body.get("slotKey"))
    img_input = body.get("imageUrl") or body.get("fileDataOrUrl") or ""
    job_code = (body.get("jobCode") or "").strip()
    brand_name = (body.get("brandName") or "").strip()
    campaign_name = (body.get("campaignName") or "").strip()
    asset_code = (body.get("assetCode") or "").strip()
    location = (body.get("location") or "").strip()

    if not img_input:
        return jsonify({"success": False, "error": "imageUrl or fileDataOrUrl is required"}), 400

    safe_cid = re.sub(r"[^a-zA-Z0-9._-]", "_", campaign_id) or "campaign"
    final_url = ""
    obj_key = ""
    provider = "supabase"
    is_sb = False
    fallback_local = False
    sb_error = None

    try:
        if isinstance(img_input, str) and is_supabase_url(img_input):
            final_url = img_input
            marker = f"/{SUPABASE_BUCKET}/"
            if marker in img_input:
                obj_key = img_input.split(marker, 1)[1]
            is_sb = True
        else:
            raw_bytes, mime_type, ext = _decode_media_input(img_input)
            if not raw_bytes:
                return jsonify({"success": False, "isSupabase": False, "error": "Unsupported media format"}), 400
            object_key = f"taaraa_os/campaigns/{safe_cid}/daily_audit/day{day_num:02d}_slot{slot_num}_{int(time.time() * 1000)}.{ext}"
            ok, public_url, final_key, err_msg = upload_image_bytes(raw_bytes, object_key, mime_type)
            if ok and public_url:
                final_url = public_url
                obj_key = final_key
                is_sb = True
            else:
                final_url = _save_local_media(raw_bytes, object_key)
                obj_key = object_key
                provider = "local"
                is_sb = False
                fallback_local = True
                sb_error = err_msg

        saved = save_campaign_daily_proof(
            campaign_id=campaign_id,
            day=day_num,
            slot_key=slot_key,
            image_url=final_url,
            slot=slot_num,
            object_key=obj_key,
            job_code=job_code,
            brand_name=brand_name,
            campaign_name=campaign_name,
            asset_code=asset_code,
            location=location,
            is_supabase=is_sb,
        )
        return jsonify({
            "success": True,
            "url": final_url,
            "supabaseUrl": final_url if is_sb else None,
            "objectKey": obj_key,
            "provider": provider,
            "isSupabase": is_sb,
            "campaignId": saved["campaignId"],
            "jobCode": saved["jobCode"],
            "day": saved["day"],
            "slot": saved["slot"],
            "slotKey": saved["slotKey"],
            "ibox": saved["ibox"],
            "boardWorkflowEntry": saved["boardWorkflowEntry"],
            "fallbackLocal": fallback_local,
            **({"supabaseError": sb_error} if sb_error else {}),
        })
    except Exception as err:
        return jsonify({
            "success": False,
            "isSupabase": is_sb,
            "url": final_url or None,
            "error": str(err),
        }), 500


def _canonical_job_code(cid: str, existing_jc: str = "") -> str:
    """Return a single canonical JOB code derived from the campaign ID across all modules."""
    clean_cid = str(cid or "").strip()
    clean_jc = str(existing_jc or "").strip()
    if clean_jc and not re.match(r"^JOB-(?:FAB|PRN|LOG|INS|PRF)-", clean_jc, re.IGNORECASE):
        return clean_jc
    if not clean_cid:
        return clean_jc
    return f"JOB-{clean_cid[4:]}" if clean_cid.startswith("CMP-") else f"JOB-{clean_cid}"


# =========================================================
# Unified Cross-Module Identity Helpers (Agency <-> Campaign <-> Stakeholder <-> QR)
# =========================================================

def _load_stakeholder_users(force_refresh: bool = False) -> list[dict[str, Any]]:
    rec = read_json_record("stakeholder_users.json", default=[], force_refresh=force_refresh)
    jdb = read_bucket_json("json_db/stakeholder_users.json", default=[], force_refresh=force_refresh)
    by_email: dict[str, dict[str, Any]] = {}
    for arr in (jdb if isinstance(jdb, list) else [], rec if isinstance(rec, list) else []):
        for row in arr:
            if not isinstance(row, dict):
                continue
            em = str(row.get("email") or "").strip().lower()
            if em:
                by_email[em] = row
    taken_sids: set[str] = set()
    return [_tid.ensure_stakeholder_user_ids(by_email[em], taken_sids) for em in sorted(by_email.keys())]


def _load_qr_activation_logs(force_refresh: bool = False) -> list[dict[str, Any]]:
    rec = read_json_record("qr_activation_logs.json", default=[], force_refresh=force_refresh)
    jdb = read_bucket_json("json_db/qr_activation_logs.json", default=[], force_refresh=force_refresh)
    merged: dict[str, dict[str, Any]] = {}
    for arr in (jdb if isinstance(jdb, list) else [], rec if isinstance(rec, list) else []):
        for item in arr:
            if not isinstance(item, dict):
                continue
            key = str(item.get("request_id") or item.get("timestamp") or secrets.token_hex(4))
            merged[key] = item
    rows = list(merged.values())
    rows.sort(key=lambda x: str(x.get("createdAt") or x.get("timestamp") or ""), reverse=True)
    return rows


def _load_or_build_identity_registry(
    *,
    ws: dict[str, Any] | None = None,
    agency_accounts: list[dict[str, Any]] | None = None,
    stakeholder_users: list[dict[str, Any]] | None = None,
    qr_logs: list[dict[str, Any]] | None = None,
    force_refresh: bool = False,
) -> dict[str, Any]:
    use_ws = ws if isinstance(ws, dict) else load_workspace(force_refresh=force_refresh)
    use_accs = agency_accounts if isinstance(agency_accounts, list) else _load_agency_accounts(force_refresh=force_refresh)
    use_stk = stakeholder_users if isinstance(stakeholder_users, list) else _load_stakeholder_users(force_refresh=force_refresh)
    use_qr = qr_logs if isinstance(qr_logs, list) else _load_qr_activation_logs(force_refresh=force_refresh)
    existing = read_json_record("identity_registry.json", default={}, force_refresh=False)
    return _tid.rebuild_identity_registry(
        agency_accounts=use_accs,
        workspace_agencies=use_ws.get("agencies") if isinstance(use_ws.get("agencies"), list) else [],
        stakeholder_users=use_stk,
        campaigns=use_ws.get("campaigns") if isinstance(use_ws.get("campaigns"), list) else [],
        qr_logs=use_qr,
        existing_registry=existing if isinstance(existing, dict) else {},
    )


# =========================================================
# Supabase-Persisted Agency Auth & Credentials
# =========================================================

_DEFAULT_AUTH_ACCOUNTS: tuple[dict[str, str], ...] = (
    {
        "email": "kaif@gmail.com",
        "password": os.environ.get("TAARAA_AGENCY_PASSWORD", "kaif@123"),
        "role": "agency",
        "label": "Agency Portal",
        "target": "/home",
    },
    {
        "email": "kaif1@gmail.com",
        "password": os.environ.get("TAARAA_BRAND_PASSWORD", "kaif@123"),
        "role": "brand",
        "label": "Brand Portal",
        "target": "/brand",
    },
)


def _hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    use_salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        use_salt.encode("utf-8"),
        120_000,
    ).hex()
    return use_salt, digest


def _verify_password(password: str, salt: str, expected_hash: str) -> bool:
    if not password or not salt or not expected_hash:
        return False
    _, computed = _hash_password(password, salt)
    return hmac.compare_digest(computed, expected_hash)


def _load_agency_accounts(force_refresh: bool = False) -> list[dict[str, Any]]:
    rec = read_json_record("agency_accounts.json", default=[], force_refresh=force_refresh)
    jdb = read_bucket_json("json_db/agency_accounts.json", default=[], force_refresh=force_refresh)
    local_rows = _local_read_doc("records/agency_accounts.json")
    by_email: dict[str, dict[str, Any]] = {}
    for arr in (
        local_rows if isinstance(local_rows, list) else [],
        jdb if isinstance(jdb, list) else [],
        rec if isinstance(rec, list) else [],
    ):
        for row in arr:
            if not isinstance(row, dict):
                continue
            em = str(row.get("email") or "").strip().lower()
            if em:
                by_email[em] = row
    return list(by_email.values())


def _save_agency_accounts(accounts: list[dict[str, Any]]) -> None:
    _parallel_write_json([
        ("records/agency_accounts.json", accounts),
        ("json_db/agency_accounts.json", accounts),
    ])
    try:
        _local_write_doc("records/agency_accounts.json", accounts)
    except Exception:
        pass


@app.route("/api/auth/register", methods=["POST"])
def api_auth_register():
    try:
        body = request.get_json(silent=True) or {}
        if not isinstance(body, dict):
            return jsonify({"success": False, "error": "Invalid JSON body."}), 400
        email = str(body.get("email") or "").strip().lower()
        password = str(body.get("password") or "")
        name = str(body.get("name") or "").strip()
        raw_role = str(body.get("role") or body.get("accountType") or "agency").strip().lower()
        role = "brand" if raw_role == "brand" else "agency"
        if not name:
            return jsonify({"success": False, "error": f"{'Brand' if role == 'brand' else 'Organization / Agency'} Name is required."}), 400
        if not email or "@" not in email:
            return jsonify({"success": False, "error": "A valid email address is required."}), 400
        if len(password) < 6:
            return jsonify({"success": False, "error": "Password must be at least 6 characters long."}), 400

        if any(str(a.get("email") or "").strip().lower() == email for a in _DEFAULT_AUTH_ACCOUNTS):
            return jsonify({"success": False, "error": "An account with this email already exists. Please sign in instead."}), 409

        accounts = _load_agency_accounts(force_refresh=True)
        if any(str(a.get("email") or "").strip().lower() == email for a in accounts):
            return jsonify({"success": False, "error": "An account with this email already exists. Please sign in instead."}), 409

        salt, pw_hash = _hash_password(password)
        now_iso = datetime.now(timezone.utc).isoformat()

        if role == "brand":
            existing_brand_ids = {
                _tid.normalize_id(a.get("code") or a.get("brandId") or "")
                for a in accounts
                if isinstance(a, dict)
            }
            brand_code = f"BRD-{secrets.token_hex(2).upper()}-{secrets.token_hex(2).upper()}"
            while brand_code in existing_brand_ids:
                brand_code = f"BRD-{secrets.token_hex(2).upper()}-{secrets.token_hex(2).upper()}"

            brand_profile = {
                "id": brand_code,
                "brandId": brand_code,
                "code": brand_code,
                "name": name,
                "business": str(body.get("business") or "Brand").strip(),
                "address": str(body.get("address") or "").strip(),
                "contact": str(body.get("contact") or "").strip(),
                "mobile": str(body.get("mobile") or "").strip(),
                "phone": str(body.get("mobile") or "").strip(),
                "email": email,
                "gst": str(body.get("gst") or "").strip(),
                "status": "Accepted",
            }
            account_row = {
                "id": f"ACC-{secrets.token_hex(4).upper()}",
                "email": email,
                "passwordSalt": salt,
                "passwordHash": pw_hash,
                "role": "brand",
                "label": name,
                "target": "/brand",
                "code": brand_code,
                "brandId": brand_code,
                "brand": brand_profile,
                "createdAt": now_iso,
                "updatedAt": now_iso,
            }
            accounts.append(account_row)
            _save_agency_accounts(accounts)

            # Mirror brand into workspace brands directory
            ws = load_workspace(force_refresh=True)
            existing_brands = [b for b in (ws.get("brands") or []) if isinstance(b, dict)]
            name_l = name.lower()
            found_b = next((i for i, b in enumerate(existing_brands) if str(b.get("name") or "").strip().lower() == name_l), None)
            b_entry = {
                "id": existing_brands[found_b].get("id") if found_b is not None else brand_code,
                "brandId": brand_code,
                "name": name,
                "contact": brand_profile["contact"],
                "email": email,
                "phone": brand_profile["mobile"],
                "address": brand_profile["address"],
                "gst": brand_profile["gst"],
                "business": brand_profile["business"],
                "status": "Accepted",
                "createdAt": now_iso,
                "updatedAt": now_iso,
            }
            if found_b is not None:
                existing_brands[found_b] = {**existing_brands[found_b], **b_entry}
            else:
                existing_brands.insert(0, b_entry)
            save_workspace_payload({"brands": existing_brands, "lastUpdated": now_iso})
            _bump_sync_version("brand_registered")
            return jsonify({
                "success": True,
                "role": "brand",
                "code": brand_code,
                "brandId": brand_code,
                "account": {
                    "email": email,
                    "role": "brand",
                    "label": name,
                    "target": "/brand",
                    "code": brand_code,
                    "brandId": brand_code,
                    "brand": brand_profile,
                },
            })

        existing_agency_ids = {
            _tid.normalize_id(a.get("agencyId") or a.get("code") or "")
            for a in accounts
            if isinstance(a, dict)
        }
        existing_stk_ids = {
            _tid.normalize_id(a.get("agencyStakeholderId") or a.get("stakeholderId") or "")
            for a in accounts
            if isinstance(a, dict)
        } | {
            _tid.normalize_id(u.get("stakeholderId") or "")
            for u in _load_stakeholder_users(force_refresh=False)
            if isinstance(u, dict)
        }
        raw_nizam = _tid.normalize_id(body.get("agencyId") or body.get("nizamId") or "")
        code = raw_nizam if (raw_nizam and raw_nizam not in existing_agency_ids) else _tid.generate_permanent_agency_id(existing_agency_ids)
        agency_stakeholder_id = _tid.generate_stakeholder_id("agency", existing_stk_ids)
        agency_profile = {
            "name": name,
            "business": str(body.get("business") or "OOH Media Agency").strip(),
            "address": str(body.get("address") or "").strip(),
            "contact": str(body.get("contact") or "").strip(),
            "mobile": str(body.get("mobile") or "").strip(),
            "email": email,
            "gst": str(body.get("gst") or "").strip(),
            "code": code,
            "agencyId": code,
            "nizamId": code,
            "agencyStakeholderId": agency_stakeholder_id,
            "stakeholderId": agency_stakeholder_id,
        }
        account_row = {
            "id": f"ACC-{secrets.token_hex(4).upper()}",
            "email": email,
            "passwordSalt": salt,
            "passwordHash": pw_hash,
            "role": "agency",
            "label": name,
            "target": "/home",
            "code": code,
            "agencyId": code,
            "agencyStakeholderId": agency_stakeholder_id,
            "stakeholderId": agency_stakeholder_id,
            "agency": agency_profile,
            "createdAt": now_iso,
            "updatedAt": now_iso,
        }
        accounts.append(account_row)
        _save_agency_accounts(accounts)

        # Mirror active agency profile into workspace so it is immediately selectable
        ws = load_workspace(force_refresh=True)
        ws["agency"] = agency_profile
        existing_agencies = [a for a in (ws.get("agencies") or []) if isinstance(a, dict)]
        name_l = name.lower()
        found_idx = next((i for i, a in enumerate(existing_agencies) if str(a.get("name") or "").strip().lower() == name_l), None)
        ag_entry = {
            "id": existing_agencies[found_idx].get("id") if found_idx is not None else code,
            "agencyId": code,
            "agencyStakeholderId": agency_stakeholder_id,
            "stakeholderId": agency_stakeholder_id,
            "name": name,
            "contact": agency_profile["contact"],
            "email": email,
            "phone": agency_profile["mobile"],
            "location": agency_profile["address"],
            "business": agency_profile["business"],
            "gst": agency_profile["gst"],
            "nizamId": code,
            "code": code,
            "status": "Accepted",
            "createdAt": now_iso,
            "updatedAt": now_iso,
        }
        if found_idx is not None:
            existing_agencies[found_idx] = {**existing_agencies[found_idx], **ag_entry}
        else:
            existing_agencies.insert(0, ag_entry)
        ws["agencies"] = existing_agencies
        ws["lastUpdated"] = now_iso
        save_workspace_payload({"agency": agency_profile, "agencies": existing_agencies, "lastUpdated": now_iso})

        try:
            reg = _load_or_build_identity_registry(ws=ws, agency_accounts=accounts, force_refresh=False)
            _parallel_write_json([
                (_tid.IDENTITY_REGISTRY_RECORDS_PATH, reg),
                (_tid.IDENTITY_REGISTRY_JSONDB_PATH, reg),
            ])
        except Exception:
            pass
        _bump_sync_version("agency_registered")
        _notify_peer_modules([
            "records/agency_accounts.json",
            "json_db/agency_accounts.json",
            "records/workspace.json",
            "json_db/workspace.json",
            _tid.IDENTITY_REGISTRY_RECORDS_PATH,
            _tid.IDENTITY_REGISTRY_JSONDB_PATH,
        ])

        return jsonify({
            "success": True,
            "code": code,
            "agencyId": code,
            "agencyStakeholderId": agency_stakeholder_id,
            "stakeholderId": agency_stakeholder_id,
            "account": {
                "email": email,
                "role": "agency",
                "label": name,
                "target": "/home",
                "code": code,
                "agencyId": code,
                "agencyStakeholderId": agency_stakeholder_id,
                "stakeholderId": agency_stakeholder_id,
                "agency": agency_profile,
            },
        })
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/auth/signin", methods=["POST"])
def api_auth_signin():
    try:
        body = request.get_json(silent=True) or {}
        if not isinstance(body, dict):
            return jsonify({"success": False, "error": "Invalid JSON body."}), 400
        email = str(body.get("email") or "").strip().lower()
        password = str(body.get("password") or "")
        if not email or not password:
            return jsonify({"success": False, "error": "Email and password are required."}), 400

        # 1. Check built-in configured Agency & Brand credentials first
        matched_email = False
        for default_acc in _DEFAULT_AUTH_ACCOUNTS:
            if str(default_acc["email"]).strip().lower() == email:
                matched_email = True
                if hmac.compare_digest(default_acc["password"], password):
                    ws = load_workspace(force_refresh=False)
                    role = str(default_acc["role"] or "agency").strip().lower()
                    target = default_acc.get("target") or _default_home_for_role(role)
                    label = (
                        ((ws.get("agency") or {}).get("name") or default_acc["label"])
                        if role == "agency"
                        else default_acc["label"]
                    )
                    code = ((ws.get("agency") or {}).get("code") or "") if role == "agency" else ""
                    session["authenticated"] = True
                    session["email"] = default_acc["email"]
                    session["role"] = role
                    session["label"] = label
                    session["code"] = code
                    session["target"] = target
                    return jsonify({
                        "success": True,
                        "validatedFrom": "default",
                        "session": {
                            "signedIn": True,
                            "email": default_acc["email"],
                            "role": role,
                            "label": label,
                            "target": target,
                            "code": code,
                            "agency": (ws.get("agency") if isinstance(ws.get("agency"), dict) else None) if role == "agency" else None,
                        },
                    })
                return jsonify({
                    "success": False,
                    "code": "INVALID_PASSWORD",
                    "error": "Incorrect password for this account. Please try again.",
                }), 401

        # 2. Validate against database-stored registered accounts (live refresh)
        accounts = _load_agency_accounts(force_refresh=True)
        for acc in accounts:
            if str(acc.get("email") or "").strip().lower() != email:
                continue
            matched_email = True
            if _verify_password(password, str(acc.get("passwordSalt") or ""), str(acc.get("passwordHash") or "")):
                role = str(acc.get("role") or "agency").strip().lower()
                target = acc.get("target") or _default_home_for_role(role)
                session["authenticated"] = True
                session["email"] = acc["email"]
                session["role"] = role
                session["label"] = acc.get("label") or (acc.get("agency") or {}).get("name") or ("Brand Portal" if role == "brand" else "Agency")
                session["code"] = acc.get("code") or acc.get("agencyId") or ""
                session["target"] = target
                return jsonify({
                    "success": True,
                    "validatedFrom": "database",
                    "session": {
                        "signedIn": True,
                        "email": acc["email"],
                        "role": role,
                        "label": session["label"],
                        "target": target,
                        "code": acc.get("code") or acc.get("agencyId") or "",
                        "agencyId": acc.get("agencyId") or acc.get("code") or "",
                        "agencyStakeholderId": acc.get("agencyStakeholderId") or acc.get("stakeholderId") or "",
                        "agency": acc.get("agency") if isinstance(acc.get("agency"), dict) else None,
                    },
                })
            return jsonify({
                "success": False,
                "code": "INVALID_PASSWORD",
                "error": "Incorrect password for this registered email. Please try again.",
            }), 401

        return jsonify({
            "success": False,
            "code": "EMAIL_NOT_FOUND" if not matched_email else "INVALID_CREDENTIALS",
            "error": "No registered Agency or Brand account found for this email.",
        }), 401
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/auth/session", methods=["GET"])
def api_auth_session():
    return jsonify({
        "authenticated": bool(session.get("authenticated")),
        "email": session.get("email") or "",
        "role": session.get("role") or "",
        "label": session.get("label") or "",
        "code": session.get("code") or "",
        "target": session.get("target") or "/home",
    })


@app.route("/api/auth/signout", methods=["POST"])
def api_auth_signout():
    session.clear()
    return jsonify({"success": True})


def wipe_all_data(*, verbose: bool = False) -> dict:
    """Erase all local documents, uploaded media, Supabase Postgres rows, and Supabase Storage objects."""
    import shutil

    summary: dict[str, Any] = {
        "success": True,
        "localFilesRemoved": 0,
        "uploadsRemoved": 0,
        "dbCleared": False,
        "storageObjectsRemoved": 0,
        "errors": [],
    }
    with _LOCK:
        # 1. Clear local JSON document store
        with _LOCAL_STORE_LOCK:
            if os.path.isdir(LOCAL_DOC_DIR):
                for root, dirs, files in os.walk(LOCAL_DOC_DIR):
                    summary["localFilesRemoved"] += len(files)
                try:
                    shutil.rmtree(LOCAL_DOC_DIR)
                except Exception as err:
                    summary["errors"].append(f"local_documents: {err}")
            os.makedirs(LOCAL_DOC_DIR, exist_ok=True)
            _LOCAL_PENDING_SYNC.clear()
            try:
                _save_pending_sync_manifest()
            except Exception as err:
                summary["errors"].append(f"pending_sync: {err}")

        # 2. Clear local uploaded media directory
        if os.path.isdir(MEDIA_DIR):
            for root, dirs, files in os.walk(MEDIA_DIR):
                summary["uploadsRemoved"] += len(files)
            try:
                shutil.rmtree(MEDIA_DIR)
            except Exception as err:
                summary["errors"].append(f"uploads: {err}")
        os.makedirs(MEDIA_DIR, exist_ok=True)

        # 3. Clear in-memory caches
        invalidate_doc_cache(None)
        _DOC_LEGACY_CHECKED.clear()
        with _CACHE_LOCK:
            _IMG_LIST_CACHE["ts"] = 0.0
            _IMG_LIST_CACHE["data"] = None

        # 4. Clear Supabase Postgres table rows (if enabled)
        try:
            if db_enabled(force_check=True):
                resp = _sb_request(
                    "DELETE",
                    SUPABASE_REST_BASE,
                    params={"path": "neq.__keep_none__"},
                    headers=_auth_headers({"Prefer": "return=minimal"}),
                    timeout=30,
                )
                if resp.ok:
                    summary["dbCleared"] = True
                else:
                    summary["errors"].append(f"Postgres DELETE HTTP {resp.status_code}: {resp.text[:200]}")
        except Exception as err:
            summary["errors"].append(f"Postgres clear: {err}")

        # 5. Delete Supabase Storage objects under records/, json_db/, taaraa_os/, images/
        for prefix in ("records", "json_db", "taaraa_os", "images"):
            try:
                items = _list_prefix_recursive(prefix)
                keys = [it.get("key") for it in items if isinstance(it, dict) and it.get("key")]
                for i in range(0, len(keys), 100):
                    batch = keys[i : i + 100]
                    ok, err = delete_objects(batch)
                    if ok:
                        summary["storageObjectsRemoved"] += len(batch)
                    elif err:
                        summary["errors"].append(f"Storage delete ({prefix}): {err}")
            except Exception as err:
                summary["errors"].append(f"Storage list ({prefix}): {err}")

        # 6. Write clean empty baseline documents with resetToken marker
        empty_ws = default_workspace()
        clean_app_state = {
            "resetToken": _CLEAN_RESET_VERSION,
            "resetAt": datetime.now(timezone.utc).isoformat(),
            "readNotifications": [],
            "boardWorkflow": {},
            "brandCreativesMap": {},
            "iboxFeeds": {},
        }
        baseline_docs: list[tuple[str, Any]] = [
            ("records/workspace.json", empty_ws),
            ("json_db/workspace.json", empty_ws),
            ("json_db/campaigns.json", []),
            ("records/app_state.json", clean_app_state),
            ("json_db/app_state.json", clean_app_state),
            ("json_db/board_workflow.json", {}),
            ("json_db/brand_creatives.json", {}),
            ("records/stakeholder_dispatches.json", {}),
            ("json_db/stakeholder_dispatches.json", {}),
            ("records/ibox_feeds.json", {}),
            ("json_db/ibox_feeds.json", {}),
            ("records/pipelines.json", {}),
            ("json_db/pipelines.json", {}),
            ("records/workflow_events.json", []),
            ("json_db/workflow_events.json", []),
            ("records/image_requests.json", []),
            ("json_db/image_requests.json", []),
            ("records/agency_accounts.json", []),
            ("json_db/agency_accounts.json", []),
        ]
        try:
            _parallel_write_json(baseline_docs)
        except Exception as err:
            summary["errors"].append(f"baseline write: {err}")

        if summary["errors"]:
            summary["success"] = False
        if verbose:
            print(f"[TAARAA OS] Reset complete: {json.dumps(summary, indent=2)}")
        return summary


_CLEAN_RESET_VERSION = "20261220_v2"
_CLEAN_RESET_MARKER = os.path.join(LOCAL_DATA_DIR, f".clean_reset_done_{_CLEAN_RESET_VERSION}")
_CLEAN_RESET_APPLIED = _IS_SERVERLESS or os.path.isfile(_CLEAN_RESET_MARKER)


def _mark_clean_reset_done() -> None:
    global _CLEAN_RESET_APPLIED
    try:
        os.makedirs(LOCAL_DATA_DIR, exist_ok=True)
        with open(_CLEAN_RESET_MARKER, "w", encoding="utf-8") as fh:
            fh.write(datetime.now(timezone.utc).isoformat())
    except OSError:
        pass
    _CLEAN_RESET_APPLIED = True


def _ensure_clean_reset_once() -> None:
    global _CLEAN_RESET_APPLIED
    if _CLEAN_RESET_APPLIED:
        return
    with _LOCK:
        if _CLEAN_RESET_APPLIED or os.path.isfile(_CLEAN_RESET_MARKER):
            _CLEAN_RESET_APPLIED = True
            return
        try:
            invalidate_doc_cache("records/app_state.json")
            existing_app = read_json_record("app_state.json", default={}, force_refresh=True)
        except Exception:
            existing_app = {}
        already_reset_cloud = (
            isinstance(existing_app, dict)
            and existing_app.get("resetToken") == _CLEAN_RESET_VERSION
        )
        if already_reset_cloud:
            import shutil

            if os.path.isdir(MEDIA_DIR):
                try:
                    shutil.rmtree(MEDIA_DIR)
                except Exception:
                    pass
            os.makedirs(MEDIA_DIR, exist_ok=True)
            invalidate_doc_cache(None)
            _DOC_LEGACY_CHECKED.clear()
            with _CACHE_LOCK:
                _IMG_LIST_CACHE["ts"] = 0.0
                _IMG_LIST_CACHE["data"] = None
        else:
            wipe_all_data(verbose=True)
        _mark_clean_reset_done()


@app.before_request
def _auto_clean_reset_before_request():
    if not _CLEAN_RESET_APPLIED:
        _ensure_clean_reset_once()


@app.route("/api/db/seed-samples", methods=["POST"])
def api_db_seed_samples():
    """Merge sample assets and sample stakeholder partners into Supabase workspace."""
    try:
        ws = load_workspace(force_refresh=True)
        existing_assets = [a for a in (ws.get("assets") or []) if isinstance(a, dict)]
        existing_asset_ids = {str(a.get("id")) for a in existing_assets if a.get("id")}
        merged_assets = existing_assets + [copy.deepcopy(a) for a in SAMPLE_ASSETS if a["id"] not in existing_asset_ids]

        existing_partners = [p for p in (ws.get("partners") or []) if isinstance(p, dict)]
        existing_partner_ids = {str(p.get("id")) for p in existing_partners if p.get("id")}
        merged_partners = existing_partners + [copy.deepcopy(p) for p in SAMPLE_PARTNERS if p["id"] not in existing_partner_ids]

        save_workspace_payload({
            "assets": merged_assets,
            "partners": merged_partners,
            "lastUpdated": datetime.now(timezone.utc).isoformat(),
        })
        return jsonify({
            "success": True,
            "assetsCount": len(merged_assets),
            "partnersCount": len(merged_partners),
            "addedAssets": len(merged_assets) - len(existing_assets),
            "addedPartners": len(merged_partners) - len(existing_partners),
        })
    except Exception as err:
        return jsonify({"success": False, "error": str(err)}), 500


@app.route("/api/db/reset-all", methods=["POST"])
def api_db_reset_all():
    res = wipe_all_data(verbose=False)
    _mark_clean_reset_done()
    return jsonify(res), (200 if res.get("success") else 500)


def _pick_available_port(preferred_port: int) -> int:
    import socket

    candidates = [preferred_port] + [p for p in (5000, 5050, 8000, 8081, 8082) if p != preferred_port]
    for port in candidates:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        try:
            sock.bind(("0.0.0.0", port))
            if port != preferred_port:
                print(f"[TAARAA OS] Port {preferred_port} unavailable/forbidden; starting on http://127.0.0.1:{port}")
            return port
        except OSError:
            continue
        finally:
            sock.close()
    return preferred_port


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="TAARAA OS server & Supabase migration runner")
    parser.add_argument(
        "--install-deps",
        action="store_true",
        help="Install pinned packages integrated from requirements.txt and exit.",
    )
    parser.add_argument(
        "--migrate",
        action="store_true",
        help="Copy JSON documents from Supabase Storage (records/ and json_db/) into Postgres app_documents and exit.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="With --migrate, list documents that would be copied without writing.",
    )
    parser.add_argument(
        "--overwrite",
        action="store_true",
        help="With --migrate, overwrite rows that already exist in Postgres app_documents.",
    )
    parser.add_argument(
        "--reset-all",
        action="store_true",
        help="Erase all local JSON data, uploads, Supabase Postgres rows, and Supabase Storage objects.",
    )
    cli_args, _ = parser.parse_known_args()
    if cli_args.reset_all:
        res = wipe_all_data(verbose=True)
        sys.exit(0 if res.get("success") else 1)
    if cli_args.migrate:
        res = migrate_bucket_json_to_db(dry_run=cli_args.dry_run, overwrite=cli_args.overwrite, verbose=True)
        sys.exit(0 if res.get("success") else 1)

    run_port = _pick_available_port(PORT)
    _ensure_clean_reset_once()
    threading.Thread(
        target=_prefetch_state_documents,
        kwargs={"include_events": True},
        daemon=True,
    ).start()
    print(f"[TAARAA OS] Starting server on http://127.0.0.1:{run_port}")
    app.run(host="0.0.0.0", port=run_port, debug=True, use_reloader=False)
