import { configureStore, createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { api } from "./api";
import type { AgentResponse, HCP, Interaction, InteractionDraft } from "./types";

const today = new Date();
const pad = (value: number) => value.toString().padStart(2, "0");

export const initialDraft: InteractionDraft = {
  hcp_name: "",
  interaction_type: "Meeting",
  interaction_date: today.toISOString().slice(0, 10),
  interaction_time: `${pad(today.getHours())}:${pad(today.getMinutes())}`,
  attendees: "",
  topics_discussed: "",
  voice_note: "",
  materials_shared: "",
  samples_distributed: "",
  objective: "",
};

type CrmState = {
  draft: InteractionDraft;
  hcps: HCP[];
  interactions: Interaction[];
  agent: AgentResponse | null;
  tools: string[];
  status: "idle" | "loading" | "saving" | "success" | "error";
  error: string | null;
};

const initialState: CrmState = {
  draft: initialDraft,
  hcps: [],
  interactions: [],
  agent: null,
  tools: [],
  status: "idle",
  error: null,
};

export const loadDashboard = createAsyncThunk("crm/loadDashboard", async () => {
  const [hcps, interactions, tools] = await Promise.all([api.hcps(), api.interactions(), api.toolsDemo()]);
  return { hcps, interactions, tools: tools.tools };
});

export const saveInteraction = createAsyncThunk("crm/saveInteraction", async (draft: InteractionDraft) => {
  return api.createInteraction(draft);
});

export const askAgent = createAsyncThunk("crm/askAgent", async ({ message, draft }: { message: string; draft: InteractionDraft }) => {
  return api.agentChat(message, draft);
});

const crmSlice = createSlice({
  name: "crm",
  initialState,
  reducers: {
    updateDraft(state, action: PayloadAction<Partial<InteractionDraft>>) {
      state.draft = { ...state.draft, ...action.payload };
    },
    resetDraft(state) {
      state.draft = { ...initialDraft };
      state.agent = null;
      state.status = "idle";
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadDashboard.pending, (state) => {
        state.status = "loading";
      })
      .addCase(loadDashboard.fulfilled, (state, action) => {
        state.hcps = action.payload.hcps;
        state.interactions = action.payload.interactions;
        state.tools = action.payload.tools;
        state.status = "idle";
      })
      .addCase(loadDashboard.rejected, (state, action) => {
        state.status = "error";
        state.error = action.error.message ?? "Unable to load dashboard";
      })
      .addCase(saveInteraction.pending, (state) => {
        state.status = "saving";
      })
      .addCase(saveInteraction.fulfilled, (state, action) => {
        state.interactions = [action.payload, ...state.interactions].slice(0, 25);
        state.agent = {
          answer: action.payload.summary,
          suggestions: [action.payload.next_action, `Compliance status: ${action.payload.compliance_status}`],
          tools_used: state.tools,
        };
        state.status = "success";
      })
      .addCase(saveInteraction.rejected, (state, action) => {
        state.status = "error";
        state.error = action.error.message ?? "Unable to save interaction";
      })
      .addCase(askAgent.pending, (state) => {
        state.status = "loading";
      })
      .addCase(askAgent.fulfilled, (state, action) => {
        state.agent = action.payload;
        state.status = "idle";
      })
      .addCase(askAgent.rejected, (state, action) => {
        state.status = "error";
        state.error = action.error.message ?? "Unable to contact assistant";
      });
  },
});

export const { updateDraft, resetDraft } = crmSlice.actions;

export const store = configureStore({
  reducer: {
    crm: crmSlice.reducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

