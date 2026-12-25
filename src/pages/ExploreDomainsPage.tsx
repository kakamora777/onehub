import { ArrowRight, ArrowUpRight, Search, ShieldCheck } from "lucide-react";
import { PageHeading } from "../components/PageHeading";
import { domainClass, pageIcons } from "../config/navigation";
import { domainInfo, domainNames } from "../data/catalog";
import type { AppPage, Service } from "../types";

export function ExploreDomainsPage({
  services,
  onNavigate,
}: {
  services: Service[];
  onNavigate: (page: AppPage) => void;
}) {
  return (
    <>
      <PageHeading
        eyebrow="DISCOVER ONEHUB"
        title="Explore domains"
        description="Four connected areas, designed around the things that matter in everyday life."
      />
      <div className="explore-intro">
        <div className="intro-symbol"><Search size={22} /></div>
        <div>
          <strong>Not sure where to start?</strong>
          <p>Use the search bar above to find scholarships, checkups, loan guides, crop resources and more.</p>
        </div>
      </div>
      <div className="explore-domain-grid">
        {domainNames.map((domain) => {
          const IconComponent = pageIcons[domain];
          const domainServices = services.filter((service) => service.domain === domain);
          const sampleCount = domainServices.filter((service) => !service.officialUrl).length;
          const officialCount = domainServices.length - sampleCount;
          return (
            <button key={domain} className={`explore-domain-card ${domainClass[domain]}`} onClick={() => onNavigate(domain)}>
              <div className="explore-domain-top">
                <div className="domain-icon"><IconComponent size={22} /></div>
                <ArrowUpRight size={18} />
              </div>
              <h2>{domain}</h2>
              <p>{domainInfo[domain].description}</p>
              <div className="explore-meta">
                {sampleCount} sample {sampleCount === 1 ? "listing" : "listings"}
                {officialCount > 0 ? ` · ${officialCount} official resource` : ""}
                <span>Explore domain <ArrowRight size={14} /></span>
              </div>
            </button>
          );
        })}
      </div>
      <div className="trust-strip">
        <ShieldCheck size={20} />
        <div>
          <strong>Know what you’re looking at</strong>
          <span>Sample listings are clearly marked. Always verify provider details and official requirements before acting.</span>
        </div>
      </div>
    </>
  );
}
