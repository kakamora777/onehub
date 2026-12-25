import { ArrowUpRight, Bookmark, BookmarkCheck, CheckCircle2 } from "lucide-react";
import { domainClass } from "../config/navigation";
import type { Service } from "../types";
import { Icon, MapPinIcon } from "./Icon";

export function ServiceCard({
  service,
  onOpen,
  horizontal = false,
  saved = false,
  onToggleSaved,
}: {
  service: Service;
  onOpen: (service: Service) => void;
  horizontal?: boolean;
  saved?: boolean;
  onToggleSaved?: (id: string) => void;
}) {
  const domain = service.domain;
  return (
    <article className={`service-card ${horizontal ? "service-horizontal" : ""}`}>
      <div className="service-topline">
        <span className={`service-domain ${domainClass[domain]}`}>{domain}</span>
        <span className="service-topline-actions">
          <span className="source-dot" title={service.source} />
          {onToggleSaved && (
            <button
              className={`save-button ${saved ? "save-active" : ""}`}
              onClick={() => onToggleSaved(service.id)}
              aria-label={saved ? `Remove ${service.name} from saved services` : `Save ${service.name}`}
              title={saved ? "Remove saved service" : "Save service"}
            >
              {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
            </button>
          )}
        </span>
      </div>
      <div className={`service-icon ${domainClass[domain]}`}>
        <Icon name={service.icon} size={19} />
      </div>
      <h3>{service.name}</h3>
      <div className="service-provider">{service.provider}</div>
      <p>{service.description}</p>
      <div className="service-facts">
        <span><CheckCircle2 size={14} />{service.eligibility}</span>
        <span><MapPinIcon />{service.location}</span>
      </div>
      <div className="service-bottom">
        <div>
          <strong>{service.priceLabel}</strong>
          <span>{service.category} · {service.availability}</span>
        </div>
        <button className="round-arrow" aria-label={`View ${service.name}`} onClick={() => onOpen(service)}>
          <ArrowUpRight size={17} />
        </button>
      </div>
      <div className="service-source">{service.source} · Updated {service.updated}</div>
    </article>
  );
}
