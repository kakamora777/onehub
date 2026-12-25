import { ArrowLeft, ArrowUpRight, MapPin, Phone, ShieldAlert, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { PageHeading } from "../../components/PageHeading";
import { nationalEmergencyContacts, type EmergencyContact } from "../../data/emergency";

export function EmergencyPage({
  isAuthenticated,
  onBack,
}: {
  isAuthenticated: boolean;
  onBack: () => void;
}) {
  const [filter, setFilter] = useState<"All" | EmergencyContact["category"]>("All");
  const [locationState, setLocationState] = useState<{
    status: "idle" | "requesting" | "granted" | "error";
    coords?: { lat: number; lng: number; accuracy: number };
    message?: string;
  }>({ status: "idle" });

  const requestLocationOnce = () => {
    if (!("geolocation" in navigator)) {
      setLocationState({ status: "error", message: "Geolocation is not supported in this browser." });
      return;
    }
    setLocationState({ status: "requesting" });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocationState({
          status: "granted",
          coords: {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: Math.round(position.coords.accuracy),
          },
        });
      },
      (error) => {
        setLocationState({
          status: "error",
          message: error.message || "Location permission was denied or unavailable.",
        });
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
    );
  };

  const categories: Array<"All" | EmergencyContact["category"]> = [
    "All",
    "National",
    "Medical",
    "Police",
    "Fire",
    "Disaster",
    "Support",
  ];
  const filteredContacts =
    filter === "All"
      ? nationalEmergencyContacts
      : nationalEmergencyContacts.filter((item) => item.category === filter);

  return (
    <div className={isAuthenticated ? "" : "onesafe-public-shell"}>
      {!isAuthenticated && (
        <header className="onesafe-public-bar">
          <div className="brand-row">
            <div className="brand-mark"><span>o</span></div>
            <div>
              <div className="brand-name">onehub<span>.</span></div>
              <div className="brand-sub">ONESAFE PUBLIC ACCESS</div>
            </div>
          </div>
          <button className="button button-outline" type="button" onClick={onBack}>
            <ArrowLeft size={15} /> Back to sign in
          </button>
        </header>
      )}

      <PageHeading
        eyebrow="ONESAFE · EMERGENCY DIRECTORY"
        title="Emergency assistance"
        description="Immediate public emergency numbers available without sign-in or AI interaction. OneHub does not contact or dispatch emergency services on your behalf."
      />

      <section className="emergency-hero-card" aria-label="Primary emergency helpline">
        <div className="emergency-hero-copy">
          <div className="emergency-badge"><ShieldAlert size={16} /> INDIA NATIONAL EMERGENCY (ERSS)</div>
          <h2>Call 112 for immediate help</h2>
          <p>
            Single pan-India helpline connecting Police, Fire, and Ambulance services. Always dial directly from your phone in a life-threatening emergency.
          </p>
        </div>
        <a className="emergency-call-button" href="tel:112" aria-label="Call India emergency number 112">
          <Phone size={20} />
          <span>Call 112</span>
        </a>
      </section>

      <div className="privacy-banner emergency-disclaimer">
        <ShieldCheck size={19} />
        <div>
          <strong>Important safety notice</strong>
          <p>
            OneHub displays verified national directory numbers for quick access. Clicking a number only opens your device dialer. No emergency service is automatically notified or dispatched by this app.
          </p>
        </div>
      </div>

      <section className="content-card emergency-location-card">
        <div>
          <div className="eyebrow">USER-INITIATED LOCATION</div>
          <h3>Share your coordinates manually</h3>
          <p>
            Request your current location once (only when you click the button) so you can read or copy it to emergency responders or a trusted contact. No background tracking is performed.
          </p>
        </div>
        <div className="emergency-location-actions">
          <button
            className="button button-outline"
            type="button"
            onClick={requestLocationOnce}
            disabled={locationState.status === "requesting"}
          >
            <MapPin size={16} />
            {locationState.status === "requesting" ? "Checking location…" : "Check my location once"}
          </button>
          {locationState.status === "granted" && locationState.coords && (
            <div className="emergency-coords" role="status">
              <strong>
                {locationState.coords.lat.toFixed(5)}, {locationState.coords.lng.toFixed(5)}
              </strong>
              <span>Approximate accuracy: ±{locationState.coords.accuracy}m</span>
              <button
                className="table-action"
                type="button"
                onClick={() => setLocationState({ status: "idle" })}
              >
                Clear coordinates
              </button>
            </div>
          )}
          {locationState.status === "error" && (
            <div className="auth-alert auth-error" role="alert">{locationState.message}</div>
          )}
        </div>
      </section>

      <section className="section-block">
        <div className="section-heading">
          <div>
            <div className="eyebrow">OFFLINE-READY DIRECTORY</div>
            <h2>Verified national helplines (India)</h2>
          </div>
          <span className="sample-chip">No login required</span>
        </div>

        <div className="education-category-row" aria-label="Filter emergency helplines">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={filter === category ? "education-category-active" : ""}
              onClick={() => setFilter(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="emergency-grid">
          {filteredContacts.map((contact) => (
            <article className="content-card emergency-contact-card" key={contact.id}>
              <div className="emergency-contact-top">
                <span className="status-badge status-neutral"><span />{contact.category}</span>
                <span className="emergency-coverage">{contact.coverage}</span>
              </div>
              <h3>{contact.label}</h3>
              <p>{contact.description}</p>
              <div className="emergency-contact-actions">
                <a className="button button-primary button-small" href={`tel:${contact.number}`}>
                  <Phone size={14} /> Dial {contact.number}
                </a>
                <a className="table-action" href={contact.officialSource} target="_blank" rel="noreferrer">
                  Official portal <ArrowUpRight size={13} />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className="health-note">
        <ShieldCheck size={18} />
        <span>
          Phase 1 baseline: interactive Leaflet maps for nearby hospitals, police, and fire stations plus trusted contact management and offline Service Worker caching are scheduled for Phase 3.
        </span>
      </div>
    </div>
  );
}
