import { ArrowRight, ArrowUpRight, MessageCircle, ShieldCheck } from "lucide-react";
import { Icon } from "../../components/Icon";
import { PageHeading } from "../../components/PageHeading";
import { domainClass } from "../../config/navigation";
import type { ApiDiagnosticError } from "../../services/apiClient";
import type { AssistantLanguage, AssistantMode, Service } from "../../types";

export function AssistantPage({
  profileName,
  prompt,
  setPrompt,
  submittedPrompt,
  language,
  setLanguage,
  asked,
  answer,
  serviceIds,
  loading,
  error,
  errorDetails,
  mode,
  geminiConfigured,
  onAsk,
  items,
  onService,
}: {
  profileName: string;
  prompt: string;
  setPrompt: (value: string) => void;
  submittedPrompt: string;
  language: AssistantLanguage;
  setLanguage: (value: AssistantLanguage) => void;
  asked: boolean;
  answer: string;
  serviceIds: string[];
  loading: boolean;
  error: string;
  errorDetails: Partial<ApiDiagnosticError> | null;
  mode: AssistantMode;
  geminiConfigured: boolean;
  onAsk: (message: string) => void;
  items: Service[];
  onService: (service: Service) => void;
}) {
  const effectivePrompt = submittedPrompt || prompt.trim();
  const terms = effectivePrompt
    .toLocaleLowerCase()
    .split(/\W+/)
    .map((term) => term.replace(/s$/, ""))
    .filter((term) => term.length > 2 && !["the", "and", "for", "are", "how", "what", "show", "can", "you", "me"].includes(term));

  const suggestions = effectivePrompt
    ? items
        .map((service) => {
          const text = `${service.name} ${service.domain} ${service.category} ${service.provider} ${service.description} ${service.eligibility}`.toLocaleLowerCase();
          const score =
            terms.reduce((total, term) => total + (text.includes(term) ? 1 : 0), 0)
            + (effectivePrompt.toLocaleLowerCase().includes("engineering") && /stem|technology/i.test(text) ? 1 : 0);
          return { service, score };
        })
        .filter((result) => result.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map((result) => result.service)
    : [];

  const generatedRecommendations = mode === "gemini" ? items.filter((service) => serviceIds.includes(service.id)) : [];
  const recommendations = generatedRecommendations.length > 0 ? generatedRecommendations : suggestions;

  return (
    <>
      <PageHeading
        eyebrow="AION · MULTI-DOMAIN AGENTIC RAG SYSTEM"
        title="How can AION help you explore?"
        description="Ask about Education, Finance, Healthcare, or Agriculture. When eligible Gemini API access is unavailable, AION can run in a clearly labelled Mock AI development mode or local sample mode. Phase 2 will add live search, citations, and agentic RAG."
      />
      <div className="assistant-layout">
        <div className="assistant-chat content-card">
          <div className="assistant-brand">
            <div className="assistant-avatar"><MessageCircle size={20} /></div>
            <div>
              <strong>AION</strong>
              <span>
                {mode === "mock"
                  ? "Mock AI development mode · NOT live Gemini"
                  : geminiConfigured
                    ? "Configurable Gemini via Cloudflare Worker"
                    : "Local sample mode · configure VITE_GEMINI_WORKER_URL to connect Worker"}
              </span>
            </div>
            <label className="assistant-lang-select" aria-label="Assistant response language">
              <select value={language} onChange={(event) => setLanguage(event.target.value as AssistantLanguage)}>
                <option value="English">English</option>
                <option value="Hindi">हिन्दी (Hindi)</option>
                <option value="Telugu">తెలుగు (Telugu)</option>
              </select>
            </label>
            <span className={`assistant-mode ${mode === "mock" ? "mode-mock" : geminiConfigured ? "mode-configured" : ""}`}>
              {mode === "mock" ? "Mock AI" : geminiConfigured ? "Gemini Worker" : "Local demo"}
            </span>
          </div>

          <div className="assistant-message">
            <div className="assistant-avatar assistant-avatar-small"><MessageCircle size={15} /></div>
            <div>
              <p>Hi {profileName}, I’m AION — OneHub’s Multi-Domain Agentic RAG assistant. What would you like to explore?</p>
              <span>
                AION · {mode === "mock" ? "Mock AI development provider" : geminiConfigured ? "Configurable Gemini integration" : "local sample mode"}
              </span>
            </div>
          </div>

          {asked && effectivePrompt && (
            <>
              <div className="user-message">{effectivePrompt}</div>
              <div className="assistant-message">
                <div className="assistant-avatar assistant-avatar-small"><MessageCircle size={15} /></div>
                <div className={error ? "assistant-error-message" : ""}>
                  <p>
                    {loading
                      ? "Asking AION…"
                      : error
                        || answer
                        || (recommendations.length
                          ? "These sample listings may be relevant. Confirm details with the official provider."
                          : "I couldn't find a close match in the sample directory. Try universal search or browse a domain.")}
                  </p>
                  {error && errorDetails && (errorDetails.model || errorDetails.upstreamStatus || errorDetails.hint) && (
                    <div className="assistant-diagnostic-box" role="status">
                      {errorDetails.model && (
                        <span><strong>Model:</strong> {errorDetails.model} ({errorDetails.apiVersion || "v1beta"})</span>
                      )}
                      {errorDetails.upstreamStatus && (
                        <span><strong>Upstream status:</strong> {errorDetails.upstreamStatus}</span>
                      )}
                      {errorDetails.upstreamMessage && (
                        <span><strong>Detail:</strong> {errorDetails.upstreamMessage}</span>
                      )}
                      {errorDetails.hint && <span><strong>Next step:</strong> {errorDetails.hint}</span>}
                    </div>
                  )}
                  <span>
                    {error
                      ? "Request failed · no AI response was generated"
                      : mode === "mock"
                        ? "MOCK AI (Development/Testing only) · NOT live Gemini"
                        : mode === "gemini"
                          ? "AI-generated · verify official details"
                          : "Local directory match · sample data only"}
                  </span>
                  {!loading && !error && recommendations.length > 0 && (
                    <div className="assistant-results">
                      {recommendations.map((service) => (
                        <button key={service.id} onClick={() => onService(service)}>
                          <span className={`mini-row-icon ${domainClass[service.domain]}`}>
                            <Icon name={service.icon} size={16} />
                          </span>
                          <span>
                            <strong>{service.name}</strong>
                            <small>{service.domain} · {service.provider}</small>
                          </span>
                          <ArrowRight size={15} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          <form
            className="assistant-input"
            onSubmit={(event) => {
              event.preventDefault();
              onAsk(prompt);
            }}
          >
            <input
              value={prompt}
              maxLength={1500}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Ask about services, scholarships, or how to get started..."
              aria-label="Message the OneHub discovery assistant"
            />
            <button aria-label="Send message" type="submit" disabled={loading}>
              <ArrowRight size={17} />
            </button>
          </form>
          <div className="assistant-disclaimer">
            AI can be wrong. Do not use for medical diagnosis or financial decisions; verify official information.
          </div>
        </div>

        <aside className="assistant-side">
          <div className="content-card">
            <div className="eyebrow">TRY ASKING</div>
            {[
              "I'm an engineering student. What can I explore?",
              "Show me affordable checkup listings",
              "How do I compare education loans?",
            ].map((item) => (
              <button key={item} onClick={() => onAsk(item)} disabled={loading}>
                {item}
                <ArrowUpRight size={15} />
              </button>
            ))}
          </div>
          <div className="assistant-trust">
            <ShieldCheck size={19} />
            <strong>Grounded, private discovery</strong>
            <span>
              When configured, Gemini receives only the question, selected domain, and language. Conversations are not saved to a shared database. Avoid entering personal or sensitive details.
            </span>
          </div>
        </aside>
      </div>
    </>
  );
}
