import type { AssistantLanguage, Role } from "../types";

export const workerBaseUrl = import.meta.env.VITE_GEMINI_WORKER_URL?.trim().replace(/\/+$/, "") ?? "";

export interface ApiDiagnosticError extends Error {
  status?: number;
  code?: string;
  geminiStatus?: number;
  upstreamStatus?: string;
  upstreamMessage?: string;
  model?: string;
  apiVersion?: string;
  hint?: string;
}

export interface WorkerHealthResponse {
  status: string;
  service: string;
  assistant?: string;
  version: string;
  authConfigured: boolean;
  aiProvider?: "gemini" | "mock";
  aiConfigured: boolean;
  timestamp: string;
}

export interface AiChatResponse {
  answer: string;
  saved: boolean;
  domain?: string;
  language?: AssistantLanguage;
  provider?: "gemini" | "mock";
  isMock?: boolean;
  model?: string;
  apiVersion?: string;
  freshness?: string;
}

export interface AiStatusResponse {
  assistant?: string;
  provider?: "gemini" | "mock";
  configured: boolean;
  model: string;
  apiVersion: string;
  authVerified: boolean;
  role: Role;
}

export interface GeminiModelsResponse {
  apiVersion: string;
  configuredModel: string;
  configuredModelListed: boolean;
  models: Array<{
    id: string;
    name: string;
    displayName: string;
    supportedGenerationMethods: string[];
  }>;
  note: string;
}

export interface MeResponse {
  uid: string;
  email: string;
  emailVerified: boolean;
  role: Role;
}

function createDiagnosticError(status: number, payload: unknown, fallbackMessage: string): ApiDiagnosticError {
  const obj = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
  const errorMessage = typeof obj.error === "string" && obj.error.trim() ? obj.error : fallbackMessage;
  const err: ApiDiagnosticError = new Error(errorMessage);
  err.status = status;
  if (typeof obj.code === "string") err.code = obj.code;
  if (typeof obj.geminiStatus === "number") err.geminiStatus = obj.geminiStatus;
  if (typeof obj.upstreamStatus === "string") err.upstreamStatus = obj.upstreamStatus;
  if (typeof obj.upstreamMessage === "string") err.upstreamMessage = obj.upstreamMessage;
  if (typeof obj.model === "string") err.model = obj.model;
  if (typeof obj.apiVersion === "string") err.apiVersion = obj.apiVersion;
  if (typeof obj.hint === "string") err.hint = obj.hint;
  return err;
}

async function parseJsonSafe(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function fetchWorkerHealth(): Promise<WorkerHealthResponse> {
  if (!workerBaseUrl) {
    throw new Error("Worker URL is not configured.");
  }
  const response = await fetch(`${workerBaseUrl}/health`, { method: "GET" });
  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw createDiagnosticError(response.status, payload, `Worker health check failed (HTTP ${response.status}).`);
  }
  return payload as WorkerHealthResponse;
}

export async function fetchMe(idToken: string): Promise<MeResponse> {
  if (!workerBaseUrl) {
    throw new Error("Worker URL is not configured.");
  }
  const response = await fetch(`${workerBaseUrl}/api/me`, {
    method: "GET",
    headers: { Authorization: `Bearer ${idToken}` },
  });
  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw createDiagnosticError(response.status, payload, `Profile verification failed (HTTP ${response.status}).`);
  }
  return payload as MeResponse;
}

export async function fetchAiStatus(idToken: string): Promise<AiStatusResponse> {
  if (!workerBaseUrl) {
    throw new Error("Worker URL is not configured.");
  }
  const response = await fetch(`${workerBaseUrl}/api/ai/status`, {
    method: "GET",
    headers: { Authorization: `Bearer ${idToken}` },
  });
  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw createDiagnosticError(response.status, payload, `AI status check failed (HTTP ${response.status}).`);
  }
  return payload as AiStatusResponse;
}

export async function fetchAvailableGeminiModels(idToken: string): Promise<GeminiModelsResponse> {
  if (!workerBaseUrl) {
    throw new Error("Worker URL is not configured.");
  }
  const response = await fetch(`${workerBaseUrl}/api/ai/models`, {
    method: "GET",
    headers: { Authorization: `Bearer ${idToken}` },
  });
  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw createDiagnosticError(response.status, payload, `Model verification failed (HTTP ${response.status}).`);
  }
  return payload as GeminiModelsResponse;
}

export async function sendAiChatRequest(params: {
  idToken: string;
  question: string;
  domain: string;
  language?: AssistantLanguage;
}): Promise<AiChatResponse> {
  if (!workerBaseUrl) {
    throw new Error("The Gemini Worker is not configured.");
  }
  // Uses /api/ai/chat; falls back transparently on legacy root-only Workers returning 404 from /api/ai/chat.
  const requestInit: RequestInit = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.idToken}`,
    },
    body: JSON.stringify({
      question: params.question,
      domain: params.domain,
      language: params.language ?? "English",
    }),
  };

  let response = await fetch(`${workerBaseUrl}/api/ai/chat`, requestInit);
  if (response.status === 404) {
    const maybeNotFound = await parseJsonSafe(response.clone());
    const isRouteMissing =
      !maybeNotFound
      || (typeof maybeNotFound === "object"
        && "code" in maybeNotFound
        && (maybeNotFound as { code?: string }).code === "NOT_FOUND");
    if (isRouteMissing) {
      response = await fetch(workerBaseUrl, requestInit);
    }
  }

  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw createDiagnosticError(
      response.status,
      payload,
      `Gemini Worker request failed (HTTP ${response.status}). Check the Worker configuration.`,
    );
  }

  if (
    !payload
    || typeof payload !== "object"
    || !("answer" in payload)
    || typeof (payload as { answer?: unknown }).answer !== "string"
    || !(payload as { answer: string }).answer.trim()
  ) {
    throw new Error("The Gemini Worker returned an unexpected response. Try again in a moment.");
  }

  return payload as AiChatResponse;
}
