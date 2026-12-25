import { ArrowRight, FileText, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { ServiceCard } from "../components/ServiceCard";
import { domainClass, domainFeatures, featureCategories, pageIcons } from "../config/navigation";
import { domainInfo } from "../data/catalog";
import { MandiSnapshot } from "../domains/agriculture/MandiSnapshot";
import { EducationExplorer } from "../domains/education/EducationExplorer";
import { BudgetPlanner } from "../domains/finance/BudgetPlanner";
import { EmiCalculator } from "../domains/finance/EmiCalculator";
import { TelehealthGuide } from "../domains/healthcare/TelehealthGuide";
import type { BudgetPlan, Domain, Service } from "../types";

export function DomainPage({
  domain,
  items,
  onService,
  onFeatureSearch,
  emi,
  budget,
  setBudget,
  marketFilter,
  setMarketFilter,
  saved,
  onToggleSaved,
}: {
  domain: Domain;
  items: Service[];
  onService: (service: Service) => void;
  onFeatureSearch: (domain: Domain, category: string) => void;
  emi: {
    emiPrincipal: string;
    emiRate: string;
    emiYears: string;
    setEmiPrincipal: (value: string) => void;
    setEmiRate: (value: string) => void;
    setEmiYears: (value: string) => void;
    emi: number;
    totalPayment: number;
  };
  budget: BudgetPlan;
  setBudget: (value: BudgetPlan | ((current: BudgetPlan) => BudgetPlan)) => void;
  marketFilter: string;
  setMarketFilter: (value: string) => void;
  saved: string[];
  onToggleSaved: (id: string) => void;
}) {
  const info = domainInfo[domain];
  const IconComponent = pageIcons[domain];
  const domainClasses = domainClass[domain];

  const [educationPath, setEducationPath] = useState<"all" | "degree" | "intermediate" | "school">("all");
  const [educationCategory, setEducationCategory] = useState("All resources");
  const [educationBoard, setEducationBoard] = useState("All curricula");
  const [educationClass, setEducationClass] = useState("All levels");
  const [educationYear, setEducationYear] = useState("All years");
  const [educationRegulation, setEducationRegulation] = useState("All regulations");

  const educationItems = items.filter(
    (item) =>
      (!item.educationAudience || educationPath === "all" || item.educationAudience === educationPath)
      && (educationCategory === "All resources" || item.category === educationCategory)
      && (educationBoard === "All curricula" || item.educationBoard === educationBoard)
      && (educationClass === "All levels" || item.educationClass === educationClass)
      && (educationYear === "All years" || item.educationYear === educationYear)
      && (educationRegulation === "All regulations" || item.educationRegulation === educationRegulation),
  );

  const setEducationPathAndClear = (path: typeof educationPath) => {
    setEducationPath(path);
    setEducationCategory("All resources");
    setEducationBoard("All curricula");
    setEducationClass("All levels");
    setEducationYear("All years");
    setEducationRegulation("All regulations");
  };

  const displayedItems = domain === "Education" ? educationItems : items;

  return (
    <>
      <div className={`domain-hero ${domainClasses}`}>
        <div className="domain-hero-icon"><IconComponent size={24} /></div>
        <div>
          <div className="eyebrow">{domain.toUpperCase()} HUB</div>
          <h1>{domain}, made easier.</h1>
          <p>{info.description}</p>
        </div>
        <div className="domain-hero-side">
          <span>
            {items.filter((item) => !item.officialUrl).length} sample listings
            {items.some((item) => item.officialUrl)
              ? ` · ${items.filter((item) => item.officialUrl).length} official resource`
              : ""}
          </span>
          <span>OneHub service directory</span>
        </div>
      </div>

      {domain === "Education" ? (
        <EducationExplorer
          items={items}
          educationPath={educationPath}
          educationCategory={educationCategory}
          educationBoard={educationBoard}
          educationClass={educationClass}
          educationYear={educationYear}
          educationRegulation={educationRegulation}
          setEducationCategory={setEducationCategory}
          setEducationBoard={setEducationBoard}
          setEducationClass={setEducationClass}
          setEducationYear={setEducationYear}
          setEducationRegulation={setEducationRegulation}
          onSelectPath={setEducationPathAndClear}
        />
      ) : (
        <div className="domain-feature-row">
          {domainFeatures[domain].map((label, index) => (
            <button
              key={label}
              onClick={() => {
                if (domain === "Finance" && index === 0) {
                  document.getElementById("budget-tool")?.scrollIntoView({ behavior: "smooth" });
                } else if (domain === "Finance" && index === 3) {
                  document.getElementById("emi-tool")?.scrollIntoView({ behavior: "smooth" });
                } else if (domain === "Agriculture" && index === 0) {
                  setMarketFilter("");
                  document.getElementById("market-snapshot")?.scrollIntoView({ behavior: "smooth" });
                } else if (domain === "Healthcare" && label === "Telemedicine") {
                  document.getElementById("telehealth-access")?.scrollIntoView({ behavior: "smooth" });
                } else {
                  onFeatureSearch(domain, featureCategories[domain][index]);
                }
              }}
            >
              <span className={`feature-dot dot-${index}`} />
              {label}
              <ArrowRight size={14} />
            </button>
          ))}
        </div>
      )}

      {domain === "Agriculture" && <MandiSnapshot marketFilter={marketFilter} setMarketFilter={setMarketFilter} />}
      {domain === "Healthcare" && <TelehealthGuide />}
      {domain === "Finance" && <BudgetPlanner budget={budget} setBudget={setBudget} />}
      {domain === "Finance" && <EmiCalculator {...emi} />}

      <section className="section-block">
        <div className="section-heading">
          <div>
            <div className="eyebrow">DISCOVER</div>
            <h2>
              {domain === "Education"
                ? "Resources and opportunities"
                : domain === "Finance"
                  ? "Tools and guides"
                  : domain === "Healthcare"
                    ? "Care near you"
                    : "Resources and listings"}
            </h2>
          </div>
          <span className="last-updated">{displayedItems.length} listings</span>
        </div>
        <div className="service-grid">
          {displayedItems.map((service) => (
            <ServiceCard key={service.id} service={service} onOpen={onService} saved={saved.includes(service.id)} onToggleSaved={onToggleSaved} />
          ))}
        </div>
        {displayedItems.length === 0 && (
          <EmptyState title="No resources match those filters" body="Try another board, class, exam year or resource type." />
        )}
      </section>

      {domain === "Healthcare" && (
        <div className="health-note">
          <ShieldCheck size={18} />
          <span>OneHub does not provide medical advice. Sample providers and appointment times are not verified; contact a qualified healthcare professional for care.</span>
        </div>
      )}
      {domain === "Education" && (
        <div className="health-note">
          <FileText size={18} />
          <span>Requirements and deadlines can change. Confirm eligibility and submission instructions with the official scholarship or institution before applying.</span>
        </div>
      )}
    </>
  );
}
