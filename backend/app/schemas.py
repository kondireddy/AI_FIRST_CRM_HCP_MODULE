from datetime import date, datetime, time

from pydantic import BaseModel, ConfigDict, Field


class HCPRead(BaseModel):
    id: int
    name: str
    specialty: str
    territory: str
    potential: str

    model_config = ConfigDict(from_attributes=True)


class InteractionBase(BaseModel):
    hcp_name: str = Field(min_length=2)
    interaction_type: str = Field(min_length=2)
    interaction_date: date
    interaction_time: time
    attendees: str = ""
    topics_discussed: str = ""
    voice_note: str = ""
    materials_shared: str = ""
    samples_distributed: str = ""
    objective: str = ""


class InteractionCreate(InteractionBase):
    pass


class InteractionUpdate(BaseModel):
    hcp_name: str | None = None
    interaction_type: str | None = None
    interaction_date: date | None = None
    interaction_time: time | None = None
    attendees: str | None = None
    topics_discussed: str | None = None
    voice_note: str | None = None
    materials_shared: str | None = None
    samples_distributed: str | None = None
    objective: str | None = None


class InteractionRead(InteractionBase):
    id: int
    summary: str
    entities: str
    next_action: str
    compliance_status: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AgentChatRequest(BaseModel):
    message: str
    draft: InteractionBase | None = None


class AgentChatResponse(BaseModel):
    answer: str
    tools_used: list[str]
    suggestions: list[str]

