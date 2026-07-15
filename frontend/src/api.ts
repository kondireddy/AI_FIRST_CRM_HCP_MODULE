import type { AgentResponse, HCP, Interaction, InteractionDraft } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8765";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || `Request failed with ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  hcps: () => request<HCP[]>("/api/hcps"),
  interactions: () => request<Interaction[]>("/api/interactions"),
  createInteraction: (draft: InteractionDraft) =>
    request<Interaction>("/api/interactions", { method: "POST", body: JSON.stringify(draft) }),
  agentChat: (message: string, draft: InteractionDraft) =>
    request<AgentResponse>("/api/agent/chat", { method: "POST", body: JSON.stringify({ message, draft }) }),
  toolsDemo: () => request<{ tools: string[] }>("/api/tools/demo"),
};
