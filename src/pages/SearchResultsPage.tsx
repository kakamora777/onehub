import { ArrowRight, Filter, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { EmptyState } from "../components/EmptyState";
import { Icon } from "../components/Icon";
import { PageHeading } from "../components/PageHeading";
import { ServiceCard } from "../components/ServiceCard";
import { domainClass } from "../config/navigation";
import { domainNames } from "../data/catalog";
import type { AssistantMode, Service } from "../types";

export function SearchResultsPage({
  results,
  categories,
  query,
  domainFilter,
  setDomainFilter,
  categoryFilter,
  setCategoryFilter,
  locationFilter,
  setLocationFilter,
  maxPrice,
  setMaxPrice,
  onService,
  saved,
  onToggleSaved,
  assistantAsked,
  assistantAnswer,
  assistantServiceIds,
  assistantLoading,
  assistantError,
  assistantMode,
  items,
  onAssistantOpen,
}: {
  results: Service[];
  categories: string[];
  query: string;
  domainFilter: string;
  setDomainFilter: (value: string) => void;
  categoryFilter: string;
  setCategoryFilter: (value: string) => void;
  locationFilter: string;
  setLocationFilter: (value: string) => void;
  maxPrice: string;
  setMaxPrice: (value: string) => void;
  onService: (service: Service) => void;
  saved: string[];
  onToggleSaved: (id: string) => void;
  assistantAsked: boolean;
  assistantAnswer: string;
  assistantServiceIds: string[];
  assistantLoading: boolean;
  assistantError: string;
  assistantMode: AssistantMode;
  items: Service[];
  onAssistantOpen: () => void;
}) {
  const assistantServices = items.filter((service) => assistantServiceIds.includes(service.id));

  return (
    <>
      <PageHeading
        eyebrow="UNIVERSAL SEARCH"
        title={query ? `Results for “${query}”` : "Discover services"}
        description="Search across education, finance, healthcare and agriculture. When there is no sample match, OneHub can ask its AI assistant for a general answer."
      />
      <div className="search-layout">
        <aside className="filter-card">
          <div className="filter-title">
            <Filter size={17} />
            <strong>Filters</strong>
            <button
              className="text-button"
              onClick={() => {
                setDomainFilter("All domains");
                setCategoryFilter("All categories");
                setLocationFilter("");
                setMaxPrice("");
              }}
            >
              Clear
            </button>
          </div>
          <label>
            Domain
            <select value={domainFilter} onChange={(event) => setDomainFilter(event.target.value)}>
              <option>All domains</option>
              {domainNames.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label>
            Category
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
              <option>All categories</option>
              {categories.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label>
            Location
            <input value={locationFilter} onChange={(event) => setLocationFilter(event.target.value)} placeholder="Any location" />
          </label>
          <label>
            Maximum listed price
            <div className="input-prefix">
              <span>₹</span>
              <input type="number" min="0" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="Any price" />
            </div>
          </label>
          <div className="filter-disclaimer">
            <ShieldCheck size={15} /> Sample records are not verified offers.
          </div>
        </aside>

        <div>
          <div className="results-top">
            <span><strong>{results.length}</strong> results</span>
            <div><SlidersHorizontal size={15} /> Most relevant</div>
          </div>
          {results.length ? (
            <div className="results-list">
              {results.map((service) => (
                <ServiceCard key={service.id} service={service} onOpen={onService} horizontal saved={saved.includes(service.id)} onToggleSaved={onToggleSaved} />
              ))}
            </div>
          ) : assistantAsked ? (
            <section className="content-card search-ai-answer">
              <div className="eyebrow">AION ASSISTANT</div>
              <h2>
                {assistantLoading
                  ? "Looking for an answer…"
                  : assistantError
                    ? "Couldn’t complete that search"
                    : "Here’s a starting point"}
              </h2>
              <p>{assistantLoading ? "Requesting an answer from AION." : assistantError || assistantAnswer}</p>
              {!assistantLoading && !assistantError && (
                <>
                  <span className="search-ai-source">
                    {assistantMode === "mock"
                      ? "Mock AI (development only) · NOT live Gemini"
                      : assistantMode === "gemini"
                        ? "AI-generated · verify official details"
                        : "Local sample mode"}
                  </span>
                  {assistantServices.length > 0 && (
                    <div className="assistant-results">
                      {assistantServices.map((service) => (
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
                </>
              )}
              {!assistantLoading && (
                <button className="button button-outline search-ai-followup" onClick={onAssistantOpen}>
                  Open AION Assistant <ArrowRight size={15} />
                </button>
              )}
            </section>
          ) : (
            <EmptyState title="No matches yet" body="Try a different search or clear one of your filters." />
          )}
        </div>
      </div>
    </>
  );
}
