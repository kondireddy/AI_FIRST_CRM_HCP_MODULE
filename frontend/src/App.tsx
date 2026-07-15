import { useEffect, useMemo, useState } from "react";
import { Bot, Calendar, CheckCircle2, ClipboardList, Clock, FileText, Mic, Pencil, RotateCcw, Save, Search, Send, Sparkles, Users } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "./store";
import { askAgent, loadDashboard, resetDraft, saveInteraction, updateDraft } from "./store";

const interactionTypes = ["Meeting", "Call", "Email", "Conference", "Field Visit"];

export function App() {
  const dispatch = useDispatch<AppDispatch>();
  const { draft, hcps, interactions, agent, tools, status, error } = useSelector((state: RootState) => state.crm);
  const [assistantMessage, setAssistantMessage] = useState("Summarize this interaction and suggest the next compliant action.");

  useEffect(() => {
    dispatch(loadDashboard());
  }, [dispatch]);

  const filteredHcps = useMemo(() => {
    const value = draft.hcp_name.toLowerCase();
    return hcps.filter((hcp) => hcp.name.toLowerCase().includes(value)).slice(0, 4);
  }, [draft.hcp_name, hcps]);

  const canSave = draft.hcp_name.trim().length > 1 && draft.topics_discussed.trim().length > 2;

  return (
    <main className="appShell">
      <section className="topBar">
        <div>
          <p className="eyebrow">AI-First CRM HCP Module</p>
          <h1>Log HCP Interaction</h1>
        </div>
        <div className="statusPill">
          <Sparkles size={16} />
          LangGraph AI Agent Active
        </div>
      </section>

      <section className="workspace">
        <div className="formPanel">
          <div className="panelHeader">
            <div>
              <h2>Interaction Details</h2>
              <p>Capture HCP activity using structured fields or assistant guidance.</p>
            </div>
            <ClipboardList size={22} />
          </div>

          <div className="formGrid">
            <label className="field hcpField">
              <span>HCP Name</span>
              <div className="inputIcon">
                <Search size={16} />
                <input
                  value={draft.hcp_name}
                  onChange={(event) => dispatch(updateDraft({ hcp_name: event.target.value }))}
                  placeholder="Search or select HCP..."
                  list="hcp-options"
                />
              </div>
              <datalist id="hcp-options">
                {hcps.map((hcp) => (
                  <option key={hcp.id} value={hcp.name} />
                ))}
              </datalist>
              {draft.hcp_name && filteredHcps.length > 0 && (
                <div className="suggestions">
                  {filteredHcps.map((hcp) => (
                    <button key={hcp.id} type="button" onClick={() => dispatch(updateDraft({ hcp_name: hcp.name }))}>
                      <strong>{hcp.name}</strong>
                      <span>{hcp.specialty} · {hcp.territory}</span>
                    </button>
                  ))}
                </div>
              )}
            </label>

            <label className="field">
              <span>Interaction Type</span>
              <select value={draft.interaction_type} onChange={(event) => dispatch(updateDraft({ interaction_type: event.target.value }))}>
                {interactionTypes.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Date</span>
              <div className="inputIcon">
                <Calendar size={16} />
                <input type="date" value={draft.interaction_date} onChange={(event) => dispatch(updateDraft({ interaction_date: event.target.value }))} />
              </div>
            </label>

            <label className="field">
              <span>Time</span>
              <div className="inputIcon">
                <Clock size={16} />
                <input type="time" value={draft.interaction_time} onChange={(event) => dispatch(updateDraft({ interaction_time: event.target.value }))} />
              </div>
            </label>

            <label className="field full">
              <span>Attendees</span>
              <div className="inputIcon">
                <Users size={16} />
                <input value={draft.attendees} onChange={(event) => dispatch(updateDraft({ attendees: event.target.value }))} placeholder="Enter attendee names..." />
              </div>
            </label>

            <label className="field full">
              <span>Topics Discussed</span>
              <textarea
                value={draft.topics_discussed}
                onChange={(event) => dispatch(updateDraft({ topics_discussed: event.target.value }))}
                placeholder="Enter key discussion points..."
              />
            </label>

            <label className="field full voice">
              <span><Mic size={15} /> Summarize from Voice Note / Enquiries Concern</span>
              <textarea
                value={draft.voice_note}
                onChange={(event) => dispatch(updateDraft({ voice_note: event.target.value }))}
                placeholder="Paste voice note transcript or conversational notes..."
              />
            </label>

            <label className="field full">
              <span>Materials Shared / Samples Distributed</span>
              <div className="split">
                <input value={draft.materials_shared} onChange={(event) => dispatch(updateDraft({ materials_shared: event.target.value }))} placeholder="Approved brochures, studies..." />
                <input value={draft.samples_distributed} onChange={(event) => dispatch(updateDraft({ samples_distributed: event.target.value }))} placeholder="Sample names / quantities..." />
              </div>
            </label>

            <label className="field full">
              <span>Follow-up Objective</span>
              <input value={draft.objective} onChange={(event) => dispatch(updateDraft({ objective: event.target.value }))} placeholder="Define next visit objective..." />
            </label>
          </div>

          {error && <div className="alert">{error}</div>}

          <div className="actions">
            <button className="secondary" type="button" onClick={() => dispatch(resetDraft())}>
              <RotateCcw size={16} />
              Clear
            </button>
            <button className="primary" type="button" disabled={!canSave || status === "saving"} onClick={() => dispatch(saveInteraction(draft))}>
              <Save size={16} />
              {status === "saving" ? "Saving..." : "Save Interaction"}
            </button>
          </div>
        </div>

        <aside className="assistantPanel">
          <div className="panelHeader">
            <div>
              <h2>AI Assistant</h2>
              <p>Agent recommendations for this form.</p>
            </div>
            <Bot size={22} />
          </div>

          <div className="assistantPrompt">
            <p>Log interaction details here to generate summaries, extract entities, check compliance, and recommend the next action.</p>
            <textarea value={assistantMessage} onChange={(event) => setAssistantMessage(event.target.value)} />
            <button type="button" onClick={() => dispatch(askAgent({ message: assistantMessage, draft }))}>
              <Send size={16} />
              Ask Assistant
            </button>
          </div>

          <div className="assistantOutput">
            <h3>Agent Output</h3>
            <p>{agent?.answer ?? "Waiting for interaction details..."}</p>
            <div className="suggestionList">
              {(agent?.suggestions ?? ["Enter HCP name and discussion points.", "Use approved material names only.", "Save to create a compliant CRM record."]).map((item) => (
                <div key={item} className="suggestionItem">
                  <CheckCircle2 size={15} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="toolList">
            <h3>LangGraph Tools</h3>
            {(tools.length ? tools : ["log_interaction", "edit_interaction", "summarize_voice_note", "extract_entities", "recommend_next_action"]).map((tool) => (
              <span key={tool}>{tool}</span>
            ))}
          </div>
        </aside>
      </section>

      <section className="history">
        <div className="historyHeader">
          <h2>Recent Interactions</h2>
          <Pencil size={18} />
        </div>
        <div className="historyGrid">
          {interactions.length === 0 ? (
            <div className="emptyState">
              <FileText size={24} />
              <p>No interactions logged yet.</p>
            </div>
          ) : (
            interactions.map((interaction) => (
              <article key={interaction.id} className="interactionCard">
                <div>
                  <strong>{interaction.hcp_name}</strong>
                  <span>{interaction.interaction_type} · {interaction.interaction_date}</span>
                </div>
                <p>{interaction.summary}</p>
                <small>{interaction.compliance_status} · {interaction.next_action}</small>
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}

