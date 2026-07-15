from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .agent_tools import edit_interaction, log_interaction
from .config import get_settings
from .database import Base, SessionLocal, engine, get_db
from .langgraph_agent import TOOLS, crm_agent
from .models import HCP, Interaction
from .schemas import AgentChatRequest, AgentChatResponse, HCPRead, InteractionCreate, InteractionRead, InteractionUpdate
from .seed import seed_hcps


settings = get_settings()
app = FastAPI(title=settings.app_name, version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_hcps(db)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "app": settings.app_name}


@app.get("/api/hcps", response_model=list[HCPRead])
def list_hcps(db: Session = Depends(get_db)) -> list[HCP]:
    return db.query(HCP).order_by(HCP.name.asc()).all()


@app.get("/api/interactions", response_model=list[InteractionRead])
def list_interactions(db: Session = Depends(get_db)) -> list[Interaction]:
    return db.query(Interaction).order_by(Interaction.created_at.desc()).limit(25).all()


@app.post("/api/interactions", response_model=InteractionRead)
def create_interaction(payload: InteractionCreate, db: Session = Depends(get_db)) -> Interaction:
    data = payload.model_dump()
    enriched = log_interaction({key: str(value) for key, value in data.items()})
    interaction = Interaction(**data, **{key: enriched[key] for key in ["summary", "entities", "next_action", "compliance_status"]})
    db.add(interaction)
    db.commit()
    db.refresh(interaction)
    return interaction


@app.patch("/api/interactions/{interaction_id}", response_model=InteractionRead)
def update_interaction(interaction_id: int, payload: InteractionUpdate, db: Session = Depends(get_db)) -> Interaction:
    interaction = db.get(Interaction, interaction_id)
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    updates = payload.model_dump(exclude_unset=True)
    for key, value in updates.items():
        setattr(interaction, key, value)
    current = {
        "hcp_name": interaction.hcp_name,
        "interaction_type": interaction.interaction_type,
        "interaction_date": str(interaction.interaction_date),
        "interaction_time": str(interaction.interaction_time),
        "attendees": interaction.attendees,
        "topics_discussed": interaction.topics_discussed,
        "voice_note": interaction.voice_note,
        "materials_shared": interaction.materials_shared,
        "samples_distributed": interaction.samples_distributed,
        "objective": interaction.objective,
    }
    enriched = edit_interaction(current, {key: str(value) for key, value in updates.items()})
    interaction.summary = enriched["summary"]
    interaction.entities = enriched["entities"]
    interaction.next_action = enriched["next_action"]
    interaction.compliance_status = enriched["compliance_status"]
    db.commit()
    db.refresh(interaction)
    return interaction


@app.post("/api/agent/chat", response_model=AgentChatResponse)
def agent_chat(payload: AgentChatRequest) -> AgentChatResponse:
    result = crm_agent.invoke({"message": payload.message, "draft": payload.draft.model_dump() if payload.draft else None})
    return AgentChatResponse(**result)


@app.get("/api/tools/demo")
def tools_demo() -> dict[str, list[str]]:
    return {"tools": [tool.name for tool in TOOLS]}
