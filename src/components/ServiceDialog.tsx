import { ArrowRight, ArrowUpRight, Bookmark, BookmarkCheck, CalendarDays, ShieldCheck, X } from "lucide-react";
import type { FormEvent } from "react";
import { domainClass } from "../config/navigation";
import type { Service } from "../types";
import { Icon } from "./Icon";

export function ServiceDialog({
  dialog,
  onClose,
  onApply,
  onBook,
  onNotify,
  onApplyStart,
  onBookStart,
  saved,
  onToggleSaved,
}: {
  dialog: { service: Service; type: "details" | "apply" | "book" };
  onClose: () => void;
  onApply: (event: FormEvent<HTMLFormElement>) => void;
  onBook: (event: FormEvent<HTMLFormElement>) => void;
  onNotify: (message: string) => void;
  onApplyStart: (service: Service) => void;
  onBookStart: (service: Service) => void;
  saved: string[];
  onToggleSaved: (id: string) => void;
}) {
  const { service, type } = dialog;
  const supportsApplicationDraft =
    service.domain === "Education" && ["Scholarship", "Internship", "Hackathons"].includes(service.category);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button className="icon-button modal-close" onClick={onClose} aria-label="Close dialog">
          <X size={18} />
        </button>
        <div className="modal-service-heading">
          <div className={`service-icon ${domainClass[service.domain]}`}>
            <Icon name={service.icon} size={20} />
          </div>
          <span className={`service-domain ${domainClass[service.domain]}`}>{service.domain}</span>
        </div>

        {type === "details" && (
          <>
            <h2 id="modal-title">{service.name}</h2>
            <div className="modal-provider">{service.provider} · {service.category}</div>
            <p className="modal-description">{service.description}</p>
            <div className="detail-grid">
              <div><span>Eligibility / requirements</span><strong>{service.eligibility}</strong></div>
              <div><span>Availability</span><strong>{service.availability}</strong></div>
              <div><span>Price / amount</span><strong>{service.priceLabel}</strong></div>
              <div><span>Location</span><strong>{service.location}</strong></div>
              <div><span>Listing source</span><strong>{service.source}</strong></div>
              <div><span>Last updated</span><strong>{service.updated}</strong></div>
            </div>
            <div className="modal-notice">
              <ShieldCheck size={17} />
              <span>
                {service.officialUrl
                  ? "Official portal link provided. Confirm current access, service availability and terms on the provider’s site."
                  : "This listing is sample information, not a verified offer. Confirm terms with the official provider."}
              </span>
            </div>
            <div className="modal-actions">
              {supportsApplicationDraft && (
                <button className="button button-primary" onClick={() => onApplyStart(service)}>
                  Start application draft <ArrowRight size={15} />
                </button>
              )}
              {service.officialUrl && (
                <a className="button button-primary" href={service.officialUrl} target="_blank" rel="noreferrer">
                  Open official service <ArrowUpRight size={15} />
                </a>
              )}
              {service.domain === "Education" && !supportsApplicationDraft && !service.officialUrl && (
                <button
                  className="button button-outline"
                  onClick={() => onNotify("Official resource links are not configured for this sample listing yet.")}
                >
                  Official resource link unavailable <ArrowUpRight size={15} />
                </button>
              )}
              {service.domain === "Healthcare" && !service.officialUrl && (
                <button className="button button-primary" onClick={() => onBookStart(service)}>
                  Request an appointment <CalendarDays size={15} />
                </button>
              )}
              <button className="button button-outline" onClick={() => onToggleSaved(service.id)}>
                {saved.includes(service.id) ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                {saved.includes(service.id) ? "Saved" : "Save service"}
              </button>
            </div>
          </>
        )}

        {type === "apply" && (
          <>
            <div className="eyebrow">EDUCATION · APPLICATION DRAFT</div>
            <h2 id="modal-title">Start an application</h2>
            <p className="modal-description">
              Create a private OneHub draft for <strong>{service.name}</strong>. This will not submit an application to an institution or scholarship provider.
            </p>
            <form className="modal-form" onSubmit={onApply}>
              <label>Full name<input name="applicant" required placeholder="Your name" /></label>
              <label>Email address<input name="email" type="email" required placeholder="you@example.com" /></label>
              <label>
                Education level
                <select name="education" required>
                  <option value="">Select one</option>
                  <option>High school</option>
                  <option>Undergraduate</option>
                  <option>Postgraduate</option>
                  <option>Other</option>
                </select>
              </label>
              <label className="consent-check">
                <input type="checkbox" required />
                I understand this saves a local draft only and I must verify and apply through the official provider.
              </label>
              <button className="button button-primary" type="submit">
                Save application draft <ArrowRight size={15} />
              </button>
            </form>
          </>
        )}

        {type === "book" && (
          <>
            <div className="eyebrow">HEALTHCARE · APPOINTMENT REQUEST</div>
            <h2 id="modal-title">Request an appointment</h2>
            <p className="modal-description">
              For {service.name}. Time slots are illustrative and your request is not a confirmed booking.
            </p>
            <form className="modal-form" onSubmit={onBook}>
              <label>Patient name<input name="patient" required placeholder="Your name" /></label>
              <label>Phone number<input name="phone" type="tel" required placeholder="+91" /></label>
              <label>
                Preferred date
                <input name="date" type="date" min={new Date().toISOString().slice(0, 10)} required />
              </label>
              <label>
                Preferred time
                <select name="time" required>
                  <option value="">Choose a sample time</option>
                  <option>10:30 AM</option>
                  <option>12:00 PM</option>
                  <option>3:30 PM</option>
                </select>
              </label>
              <label className="consent-check">
                <input type="checkbox" required />
                I understand the provider must confirm this request directly.
              </label>
              <button className="button button-primary" type="submit">
                Save appointment request <ArrowRight size={15} />
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
