export type InteractionDraft = {
  hcp_name: string;
  interaction_type: string;
  interaction_date: string;
  interaction_time: string;
  attendees: string;
  topics_discussed: string;
  voice_note: string;
  materials_shared: string;
  samples_distributed: string;
  objective: string;
};

export type HCP = {
  id: number;
  name: string;
  specialty: string;
  territory: string;
  potential: string;
};

export type Interaction = InteractionDraft & {
  id: number;
  summary: string;
  entities: string;
  next_action: string;
  compliance_status: string;
  created_at: string;
  updated_at: string;
};

export type AgentResponse = {
  answer: string;
  tools_used: string[];
  suggestions: string[];
};

