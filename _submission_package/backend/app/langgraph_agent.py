from __future__ import annotations

import warnings
from dataclasses import dataclass
from typing import Any, TypedDict

warnings.filterwarnings(
    "ignore",
    message="Core Pydantic V1 functionality isn't compatible with Python 3.14 or greater.",
    category=UserWarning,
)

from langgraph.graph import END, StateGraph

from .agent_tools import compliance_check, extract_entities, log_interaction, recommend_next_action, summarize_voice_note
from .config import get_settings


class AgentState(TypedDict):
    message: str
    draft: dict[str, Any] | None
    answer: str
    tools_used: list[str]
    suggestions: list[str]


@dataclass(frozen=True)
class ToolSpec:
    name: str
    description: str


TOOLS = [
    ToolSpec("log_interaction", "Capture and enrich an HCP interaction."),
    ToolSpec("edit_interaction", "Modify already logged interaction data."),
    ToolSpec("summarize_voice_note", "Summarize a voice note or free-form interaction note."),
    ToolSpec("extract_entities", "Extract HCP, product, attendee, sample, and material entities."),
    ToolSpec("recommend_next_action", "Recommend a compliant sales follow-up action."),
    ToolSpec("compliance_check", "Check for missing required data or risky terms."),
]


def _llm_answer(message: str, draft: dict[str, Any] | None) -> str | None:
    settings = get_settings()
    if not settings.groq_api_key:
        return None
    try:
        from langchain_core.messages import HumanMessage, SystemMessage
        from langchain_groq import ChatGroq

        llm = ChatGroq(api_key=settings.groq_api_key, model=settings.groq_model, temperature=0.2)
        response = llm.invoke(
            [
                SystemMessage(
                    content=(
                        "You are an AI-first CRM assistant for life-science field representatives. "
                        "Be concise, compliant, and focus on logging HCP interactions."
                    )
                ),
                HumanMessage(content=f"User message: {message}\nDraft interaction: {draft or {}}"),
            ]
        )
        return str(response.content)
    except Exception:
        return None


def _agent_node(state: AgentState) -> AgentState:
    draft = state.get("draft") or {}
    message = state["message"]
    enrichment = log_interaction({**draft, "voice_note": draft.get("voice_note") or message})
    llm_response = _llm_answer(message, draft)
    answer = llm_response or (
        "I reviewed the interaction draft. "
        f"Compliance status: {enrichment['compliance_status']}. "
        f"Suggested next action: {enrichment['next_action']}"
    )
    return {
        **state,
        "answer": answer,
        "tools_used": enrichment["tools_used"],
        "suggestions": [
            enrichment["summary"],
            enrichment["next_action"],
            f"Compliance status: {enrichment['compliance_status']}",
        ],
    }


def build_agent():
    graph = StateGraph(AgentState)
    graph.add_node("crm_agent", _agent_node)
    graph.set_entry_point("crm_agent")
    graph.add_edge("crm_agent", END)
    return graph.compile()


crm_agent = build_agent()
