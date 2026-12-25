import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Award,
  CalendarDays,
  Check,
  FileText,
  GraduationCap,
  HeartPulse,
  Landmark,
  Search,
  Sprout,
  Wallet,
} from "lucide-react";
import { ServiceCard } from "../components/ServiceCard";
import { EmptyState } from "../components/EmptyState";
import { StatusBadge } from "../components/StatusBadge";
import { domainClass, pageIcons } from "../config/navigation";
import { domainInfo, domainNames } from "../data/catalog";
import type { AppPage, Application, Booking, Profile, Service } from "../types";

export function OverviewPage({
  profile,
  services,
  savedCount,
  applications,
  bookings,
  onNavigate,
  onExplore,
  onService,
  saved,
  onToggleSaved,
}: {
  profile: Profile;
  services: Service[];
  savedCount: number;
  applications: Application[];
  bookings: Booking[];
  onNavigate: (page: AppPage) => void;
  onExplore: (term: string) => void;
  onService: (service: Service) => void;
  saved: string[];
  onToggleSaved: (id: string) => void;
}) {
  const featured = services.filter((service) => service.featured);

  return (
    <>
      <section className="hero-panel">
        <div className="hero-copy">
          <div className="hero-kicker"><span className="sparkle">✳</span> YOUR WORLD, IN ONE PLACE</div>
          <h1>Everything important.<br /><span>One connected experience.</span></h1>
          <p>Discover services, opportunities, information, and tools across multiple domains through one intelligent platform.</p>
          <form
            className="hero-search"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              onExplore(String(data.get("hero-query") || ""));
            }}
          >
            <Search size={19} />
            <input name="hero-query" placeholder="What are you looking for today?" aria-label="Search OneHub" />
            <button type="submit">Search <ArrowRight size={16} /></button>
          </form>
          <div className="hero-hints">
            <span>Try</span>
            {["engineering scholarships", "affordable checkups", "student loans"].map((item) => (
              <button key={item} onClick={() => onExplore(item)}>{item}</button>
            ))}
          </div>
          <p className="hero-search-note">When configured, unmatched searches may be sent to Gemini. Avoid personal or sensitive details.</p>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-center"><span>one</span><small>connected</small></div>
          <div className="orbit-node node-education"><GraduationCap size={19} /></div>
          <div className="orbit-node node-finance"><Wallet size={19} /></div>
          <div className="orbit-node node-health"><HeartPulse size={19} /></div>
          <div className="orbit-node node-agri"><Sprout size={19} /></div>
          <div className="hero-spark spark-one">✦</div>
          <div className="hero-spark spark-two">✧</div>
        </div>
        <div className="hero-footnote">
          <span><Check size={14} /> One place to explore</span>
          <span><Check size={14} /> You stay in control</span>
          <span><Check size={14} /> Clear about what’s verified</span>
        </div>
      </section>

      <div className="welcome-row">
        <div>
          <div className="eyebrow">YOUR OVERVIEW</div>
          <h2>Good morning, {profile.name.split(" ")[0]} <span className="wave">✦</span></h2>
          <p>Here’s what’s happening across your OneHub today.</p>
        </div>
        <button className="button button-outline" onClick={() => onNavigate("Explore Domains")}>
          Explore all domains <ArrowRight size={16} />
        </button>
      </div>

      <section className="domain-grid">
        {domainNames.map((domain) => {
          const info = domainInfo[domain];
          const IconComponent = pageIcons[domain];
          const domainServices = services.filter((service) => service.domain === domain);
          const sampleCount = domainServices.filter((service) => !service.officialUrl).length;
          const officialCount = domainServices.length - sampleCount;
          return (
            <button className={`domain-card ${domainClass[domain]}`} key={domain} onClick={() => onNavigate(domain)}>
              <div className="domain-card-top">
                <div className="domain-icon"><IconComponent size={21} /></div>
                <ArrowUpRight size={17} className="domain-arrow" />
              </div>
              <h3>{domain}</h3>
              <p>{info.description}</p>
              <div className="domain-card-bottom">
                <span>
                  {sampleCount} sample {sampleCount === 1 ? "listing" : "listings"}
                  {officialCount > 0 ? ` · ${officialCount} official resource` : ""}
                </span>
                <span className="domain-pill">Explore <ArrowRight size={13} /></span>
              </div>
            </button>
          );
        })}
      </section>

      <section className="section-block">
        <div className="section-heading">
          <div><div className="eyebrow">A QUICK LOOK</div><h2>Your activity</h2></div>
          <span className="last-updated">Updated just now</span>
        </div>
        <div className="stats-grid">
          <button className="stat-card" onClick={() => onNavigate("Saved Services")}>
            <div className="stat-icon stat-violet"><Award size={18} /></div>
            <span className="stat-label">Saved services</span>
            <strong>{savedCount.toString().padStart(2, "0")}</strong>
            <span className="stat-foot">In your shortlist <ArrowRight size={13} /></span>
          </button>
          <button className="stat-card" onClick={() => onNavigate("My Applications")}>
            <div className="stat-icon stat-blue"><FileText size={18} /></div>
            <span className="stat-label">Applications</span>
            <strong>{applications.length.toString().padStart(2, "0")}</strong>
            <span className="stat-foot">Drafts & in progress <ArrowRight size={13} /></span>
          </button>
          <button className="stat-card" onClick={() => onNavigate("My Bookings")}>
            <div className="stat-icon stat-rose"><CalendarDays size={18} /></div>
            <span className="stat-label">Booking requests</span>
            <strong>{bookings.length.toString().padStart(2, "0")}</strong>
            <span className="stat-foot">Provider confirmation needed <ArrowRight size={13} /></span>
          </button>
          <button className="stat-card" onClick={() => onNavigate("My Transactions")}>
            <div className="stat-icon stat-green"><Landmark size={18} /></div>
            <span className="stat-label">Transactions</span>
            <strong>00</strong>
            <span className="stat-foot">No real payments in demo <ArrowRight size={13} /></span>
          </button>
        </div>
      </section>

      <section className="section-block">
        <div className="section-heading">
          <div><div className="eyebrow">PICKED FOR YOU</div><h2>Worth exploring</h2></div>
          <button className="text-button" onClick={() => onNavigate("Explore Domains")}>View all <ArrowRight size={15} /></button>
        </div>
        <div className="service-grid">
          {featured.slice(0, 4).map((service) => (
            <ServiceCard key={service.id} service={service} onOpen={onService} saved={saved.includes(service.id)} onToggleSaved={onToggleSaved} />
          ))}
        </div>
      </section>

      <section className="bottom-grid">
        <div className="content-card mini-list-card">
          <div className="section-heading">
            <div><div className="eyebrow">KEEP MOVING</div><h3>Continue where you left off</h3></div>
            <button className="text-button" onClick={() => onNavigate("My Applications")}>View all</button>
          </div>
          {applications.length === 0 ? (
            <EmptyState title="No applications yet" body="Explore education opportunities to get started." />
          ) : (
            applications.slice(0, 2).map((app) => (
              <div className="mini-list-row" key={app.id}>
                <div className="mini-row-icon domain-blue"><FileText size={18} /></div>
                <div className="mini-row-copy"><strong>{app.service}</strong><span>{app.id} · {app.date}</span></div>
                <StatusBadge status={app.status} />
              </div>
            ))
          )}
        </div>
        <div className="content-card tip-card">
          <div className="tip-badge"><Activity size={17} /></div>
          <div className="eyebrow">ONEHUB TIP</div>
          <h3>Small steps, real progress.</h3>
          <p>Save a service to compare it later, or update your profile to make discovery more relevant.</p>
          <button className="text-button" onClick={() => onNavigate("Settings")}>
            Complete your profile <ArrowRight size={15} />
          </button>
        </div>
      </section>
    </>
  );
}
