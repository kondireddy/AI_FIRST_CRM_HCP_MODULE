from __future__ import annotations

import json
import re
from datetime import datetime
from typing import Any


PRODUCT_PATTERNS = ["cardio", "derma", "oncology", "diabetes", "vaccine", "renal", "respiratory"]


def _split_csv(value: str) -> list[str]:
    return [item.strip() for item in re.split(r"[,;\n]", value or "") if item.strip()]


def extract_entities(payload: dict[str, Any]) -> dict[str, Any]:
    text = " ".join(
        str(payload.get(key, ""))
        for key in ["topics_discussed", "voice_note", "materials_shared", "samples_distributed", "objective"]
    ).lower()
    products = [item.title() for item in PRODUCT_PATTERNS if item in text]
    attendees = _split_csv(str(payload.get("attendees", "")))
    materials = _split_csv(str(payload.get("materials_shared", "")))
    samples = _split_csv(str(payload.get("samples_distributed", "")))
    return {
        "hcp": payload.get("hcp_name", ""),
        "products": products or ["General portfolio"],
        "attendees": attendees,
        "materials": materials,
        "samples": samples,
    }


def summarize_voice_note(payload: dict[str, Any]) -> str:
    source = payload.get("voice_note") or payload.get("topics_discussed") or ""
    if not source.strip():
        return "No voice note supplied. Summary generated from structured fields only."
    sentences = re.split(r"(?<=[.!?])\s+", source.strip())
    return " ".join(sentences[:2])[:420]


def compliance_check(payload: dict[str, Any]) -> dict[str, Any]:
    missing = []
    for key, label in {
        "hcp_name": "HCP name",
        "interaction_type": "interaction type",
        "interaction_date": "date",
        "interaction_time": "time",
        "topics_discussed": "topics discussed",
    }.items():
        if not str(payload.get(key, "")).strip():
            missing.append(label)
    text = f"{payload.get('topics_discussed', '')} {payload.get('voice_note', '')}".lower()
    risky_terms = [term for term in ["guarantee", "off-label", "cash", "gift"] if term in text]
    if missing:
        status = "Needs Review"
    elif risky_terms:
        status = "Compliance Review"
    else:
        status = "Ready"
    return {"status": status, "missing": missing, "risk_terms": risky_terms}


def recommend_next_action(payload: dict[str, Any], compliance: dict[str, Any] | None = None) -> str:
    if compliance and compliance.get("status") != "Ready":
        return "Resolve compliance gaps, then schedule a focused follow-up with approved materials."
    topics = payload.get("topics_discussed", "").lower()
    if "sample" in topics or payload.get("samples_distributed"):
        return "Follow up in 7 days to capture sample feedback and update product interest."
    if "concern" in topics or "objection" in topics:
        return "Send approved evidence response and book a clarification visit this week."
    return "Schedule a follow-up call within 2 weeks and share approved leave-behind material."


def log_interaction(payload: dict[str, Any]) -> dict[str, Any]:
    entities = extract_entities(payload)
    voice_summary = summarize_voice_note(payload)
    compliance = compliance_check(payload)
    next_action = recommend_next_action(payload, compliance)
    summary = (
        f"{payload.get('interaction_type', 'Interaction')} with {payload.get('hcp_name', 'the HCP')} "
        f"on {payload.get('interaction_date', datetime.utcnow().date())}. "
        f"Topics: {payload.get('topics_discussed') or 'not provided'}. {voice_summary}"
    )
    return {
        "summary": summary.strip(),
        "entities": json.dumps(entities),
        "next_action": next_action,
        "compliance_status": compliance["status"],
        "tools_used": [
            "log_interaction",
            "summarize_voice_note",
            "extract_entities",
            "compliance_check",
            "recommend_next_action",
        ],
    }


def edit_interaction(existing: dict[str, Any], updates: dict[str, Any]) -> dict[str, Any]:
    changed = {key: value for key, value in updates.items() if value is not None}
    merged = {**existing, **changed}
    enriched = log_interaction(merged)
    enriched["changed_fields"] = sorted(changed.keys())
    return enriched

