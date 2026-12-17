import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import {
  Activity, ArrowRight, ArrowUpRight, Award, Bell, BookOpen, Bookmark, BookmarkCheck, BriefcaseBusiness,
  CalendarDays, Check, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, ClipboardCheck,
  CloudSun, FileText, Filter, GraduationCap, HeartPulse, Home, Landmark, Leaf, LogOut,
  Menu, MessageCircle, Moon, Search, Settings, ShieldCheck, SlidersHorizontal, Sprout, Stethoscope,
  Store, Sun, Wallet, X, type LucideIcon,
} from "lucide-react";
import { domainInfo, domainNames, marketPrices, services as initialServices, type Domain, type Service } from "./data";

type AppPage =
  | "Overview" | "Explore Domains" | Domain | "My Applications" | "My Bookings"
  | "My Transactions" | "Saved Services" | "Notifications" | "My Documents"
  | "AI Assistant" | "Settings" | "Admin dashboard" | "Provider dashboard" | "Search results";
type Role = "member" | "provider" | "admin";
type Application = { id: string; service: string; domain: Domain; date: string; status: string };
type Booking = { id: string; provider: string; date: string; time: string; status: string };
type BudgetPlan = { income: string; categories: { housing: string; food: string; transport: string; education: string; other: string } };
type DocumentItem = { id: string; name: string; category: string; size: number; dataUrl: string; added: string };
type Profile = { name: string; email: string; phone: string; location: string; education: string; interests: string; language: string };
type AssistantMode = "local" | "gemini";
type AssistantCacheStatus = "hit" | "saved" | "not_saved" | "not_configured";
type Theme = "light" | "dark";
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, "") ?? "";
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";

const iconMap: Record<string, LucideIcon> = {
  award: Award, book: BookOpen, briefcase: BriefcaseBusiness, clipboard: ClipboardCheck,
  calculator: SlidersHorizontal, landmark: Landmark, shield: ShieldCheck, heart: HeartPulse,
  activity: Activity, user: Stethoscope, cloud: CloudSun, sprout: Sprout, store: Store,
};
const pageIcons: Record<string, LucideIcon> = {
  Overview: Home, "Explore Domains": Search, Education: GraduationCap, Finance: Wallet,
  Healthcare: HeartPulse, Agriculture: Leaf, "My Applications": FileText, "My Bookings": CalendarDays,
  "My Transactions": Landmark, "Saved Services": Award, Notifications: Bell,
  "My Documents": FileText, "AI Assistant": MessageCircle, Settings,
};
const domainClass: Record<Domain, string> = {
  Education: "domain-blue", Finance: "domain-green", Healthcare: "domain-rose", Agriculture: "domain-lime",
};
const navGroups = [
  ["Overview", "Explore Domains"],
  ["Education", "Finance", "Healthcare", "Agriculture"],
  ["My Applications", "My Bookings", "My Transactions", "Saved Services"],
  ["Notifications", "My Documents", "AI Assistant", "Settings"],
] as const;
const domainFeatures: Record<Domain, string[]> = {
  Education: ["Scholarships", "Courses", "Internships", "Exam resources"],
  Finance: ["Budget planner", "Loan guides", "Insurance", "EMI calculator"],
  Healthcare: ["Doctors", "Clinics", "Labs", "Health resources"],
  Agriculture: ["Market prices", "Weather", "Crop resources", "Marketplace", "Government schemes"],
};
const featureCategories: Record<Domain, string[]> = {
  Education: ["Scholarship", "Course", "Internship", "Exam preparation"],
  Finance: ["Money tools", "Loans", "Financial literacy", "Money tools"],
  Healthcare: ["Doctor", "Clinic", "Lab", "All categories"],
  Agriculture: ["All categories", "Weather", "Crop resources", "Marketplace", "Government schemes"],
};
const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const searchAliases: Record<string, string[]> = {
  engineer: ["engineer", "engineering", "stem", "technology"],
  engineering: ["engineering", "engineer", "stem", "technology"],
  scholarship: ["scholarship", "scholarships", "grant", "funding"],
  scholarships: ["scholarship", "scholarships", "grant", "funding"],
  course: ["course", "courses", "learning", "training"],
  courses: ["course", "courses", "learning", "training"],
  internship: ["internship", "internships", "early careers"],
  internships: ["internship", "internships", "early careers"],
  student: ["student", "students", "education", "learner"],
  students: ["student", "students", "education", "learner"],
  loan: ["loan", "loans", "lender"],
  loans: ["loan", "loans", "lender"],
  checkup: ["checkup", "checkups"],
  checkups: ["checkup", "checkups"],
  doctor: ["doctor", "doctors", "physician", "medicine"],
  doctors: ["doctor", "doctors", "physician", "medicine"],
  scheme: ["scheme", "schemes", "government", "program", "support"],
  schemes: ["scheme", "schemes", "government", "program", "support"],
  bangalore: ["bangalore", "bengaluru"],
  bengaluru: ["bengaluru", "bangalore"],
  mysore: ["mysore", "mysuru"],
  mysuru: ["mysuru", "mysore"],
};
const ignoredSearchTerms = new Set(["a", "an", "and", "for", "find", "in", "me", "near", "the", "to", "with"]);
const priceSearchTerms = new Set(["affordable", "budget", "cheap", "cheapest", "inexpensive", "lowcost", "lowest"]);

function searchTokens(query: string) {
  return query.toLocaleLowerCase().match(/[a-z0-9]+/g)?.filter((token) => !ignoredSearchTerms.has(token) && !priceSearchTerms.has(token)) ?? [];
}

function useLocalState<T>(key: string, initialValue: T, onStorageError: () => void) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = window.localStorage.getItem(key);
      return saved ? (JSON.parse(saved) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      onStorageError();
    }
  }, [key, value]);
  return [value, setValue] as const;
}

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const Component = iconMap[name] ?? CircleHelp;
  return <Component size={size} strokeWidth={1.8} aria-hidden="true" />;
}

function App() {
  const [page, setPage] = useState<AppPage>("Overview");
  const [storageError, setStorageError] = useState(false);
  const storageFailure = () => setStorageError(true);
  const [mobileNav, setMobileNav] = useState(false);
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [domainFilter, setDomainFilter] = useState("All domains");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [locationFilter, setLocationFilter] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [saved, setSaved] = useLocalState<string[]>("onehub:saved", ["s-scholarship-tech", "s-checkup"], storageFailure);
  const [applications, setApplications] = useLocalState<Application[]>("onehub:applications", [
    { id: "APP-24018", service: "National STEM Scholars Program", domain: "Education", date: "12 Dec 2026", status: "In progress" },
  ], storageFailure);
  const [bookings, setBookings] = useLocalState<Booking[]>("onehub:bookings", [
    { id: "BK-1032", provider: "Demo Community Clinic", date: "22 Dec 2026", time: "10:30 AM", status: "Request pending" },
  ], storageFailure);
  const [documents, setDocuments] = useLocalState<DocumentItem[]>("onehub:documents", [], storageFailure);
  const [profile, setProfile] = useLocalState<Profile>("onehub:profile", {
    name: "OneHub Member", email: "", phone: "", location: "Bengaluru, Karnataka",
    education: "Undergraduate · Engineering", interests: "Technology, scholarships, personal finance", language: "English",
  }, storageFailure);
  const [role, setRole] = useLocalState<Role>("onehub:role", "member", storageFailure);
  const [theme, setTheme] = useLocalState<Theme>("onehub:theme", "light", storageFailure);
  const [allServices, setAllServices] = useLocalState<(Service & { approvalStatus?: string })[]>("onehub:services", initialServices, storageFailure);
  const [dialog, setDialog] = useState<{ service: Service; type: "details" | "apply" | "book" } | null>(null);
  const [toast, setToast] = useState("");
  const [profileMenu, setProfileMenu] = useState(false);
  const [authDialog, setAuthDialog] = useState(false);
  const [assistantPrompt, setAssistantPrompt] = useState("");
  const [assistantAsked, setAssistantAsked] = useState(false);
  const [assistantAnswer, setAssistantAnswer] = useState("");
  const [assistantServiceIds, setAssistantServiceIds] = useState<string[]>([]);
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantError, setAssistantError] = useState("");
  const [assistantMode, setAssistantMode] = useState<AssistantMode>("local");
  const [assistantCacheStatus, setAssistantCacheStatus] = useState<AssistantCacheStatus>("not_configured");
  const [searchSubmission, setSearchSubmission] = useState(0);
  const handledSearchSubmission = useRef(0);
  const assistantRequestId = useRef(0);
  const [emiPrincipal, setEmiPrincipal] = useState("500000");
  const [emiRate, setEmiRate] = useState("9.5");
  const [emiYears, setEmiYears] = useState("5");
  const [marketFilter, setMarketFilter] = useState("");
  const [budget, setBudget] = useLocalState<BudgetPlan>("onehub:budget", {
    income: "45000",
    categories: { housing: "15000", food: "8000", transport: "3000", education: "4000", other: "5000" },
  }, storageFailure);
  const [newServiceName, setNewServiceName] = useState("");
  const [newServiceDomain, setNewServiceDomain] = useState<Domain>("Education");
  const [newServiceDescription, setNewServiceDescription] = useState("");
  const [newServicePrice, setNewServicePrice] = useState("0");
  const [newServiceCategory, setNewServiceCategory] = useState("Opportunity");
  const [toastTimer, setToastTimer] = useState<number | null>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const [demoIdentityMigrated, setDemoIdentityMigrated] = useLocalState("onehub:migrations:generic-demo-identity", false, storageFailure);
  const [schemeGuideMigrated, setSchemeGuideMigrated] = useLocalState("onehub:migrations:agriculture-scheme-guide", false, storageFailure);

  useEffect(() => {
    if (demoIdentityMigrated) return;
    if (profile.name === "Maya Sharma" && profile.email === "maya@example.com") {
      setProfile((current) => ({ ...current, name: "OneHub Member", email: "" }));
    }
    setDemoIdentityMigrated(true);
  }, [demoIdentityMigrated, profile.email, profile.name, setDemoIdentityMigrated, setProfile]);

  useEffect(() => {
    if (schemeGuideMigrated) return;
    const schemeGuide = initialServices.find((service) => service.id === "s-agri-scheme-guide");
    if (schemeGuide) {
      setAllServices((current) => current.some((service) => service.id === schemeGuide.id) ? current : [...current, schemeGuide]);
    }
    setSchemeGuideMigrated(true);
  }, [schemeGuideMigrated, setAllServices, setSchemeGuideMigrated]);

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === "k") {
        event.preventDefault();
        document.querySelector<HTMLInputElement>(".top-search input")?.focus();
      }
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  const notify = (message: string) => {
    setToast(message);
    if (toastTimer) window.clearTimeout(toastTimer);
    setToastTimer(window.setTimeout(() => setToast(""), 3200));
  };

  const visibleServices = allServices.filter((service) => service.approvalStatus !== "Pending review");
  const searchResults = useMemo(() => {
    const text = submittedQuery.toLocaleLowerCase().trim();
    const tokens = searchTokens(text);
    const priceSensitive = /\b(affordable|budget|cheap|cheapest|inexpensive|low[-\s]?cost|lowest)\b/.test(text);
    const parsedMax = Number(maxPrice);
    const results = visibleServices.filter((service) => {
      const searchableText = [
        service.name, service.domain, service.category, service.provider, service.description,
        service.eligibility, service.availability, service.location, service.priceLabel, service.source,
      ].join(" ").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
      const matchesText = tokens.length === 0 || tokens.every((token) =>
        (searchAliases[token] ?? [token]).some((term) => ` ${searchableText} `.includes(` ${term} `)));
      const matchesDomain = domainFilter === "All domains" || service.domain === domainFilter;
      const matchesCategory = categoryFilter === "All categories" || service.category === categoryFilter;
      const matchesLocation = !locationFilter || service.location.toLocaleLowerCase().includes(locationFilter.toLocaleLowerCase());
      const matchesPrice = !maxPrice || service.price <= parsedMax;
      return matchesText && matchesDomain && matchesCategory && matchesLocation && matchesPrice;
    });
    return priceSensitive ? results.sort((left, right) => left.price - right.price) : results;
  }, [categoryFilter, domainFilter, locationFilter, maxPrice, submittedQuery, visibleServices]);

  const monthlyRate = Number(emiRate) / 1200;
  const months = Number(emiYears) * 12;
  const principal = Number(emiPrincipal);
  const emi = principal > 0 && months > 0
    ? monthlyRate === 0 ? principal / months : principal * monthlyRate * ((1 + monthlyRate) ** months) / (((1 + monthlyRate) ** months) - 1)
    : 0;
  const totalPayment = emi * months;

  const navigate = (nextPage: AppPage) => {
    setPage(nextPage);
    setMobileNav(false);
    setProfileMenu(false);
    if (nextPage !== "Search results") {
      setSubmittedQuery("");
      setQuery("");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submitSearch = (term: string) => {
    const cleanQuery = term.trim();
    assistantRequestId.current += 1;
    setAssistantLoading(false);
    setQuery(cleanQuery);
    setSubmittedQuery(cleanQuery);
    setDomainFilter("All domains");
    setCategoryFilter("All categories");
    setLocationFilter("");
    setMaxPrice("");
    setAssistantAsked(false);
    setAssistantAnswer("");
    setAssistantServiceIds([]);
    setAssistantError("");
    setAssistantCacheStatus("not_configured");
    setSearchSubmission((current) => current + 1);
    setPage("Search results");
    setMobileNav(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const runSearch = (event?: FormEvent) => {
    event?.preventDefault();
    submitSearch(query);
  };

  const exploreFeature = (domain: Domain, category: string) => {
    setDomainFilter(domain);
    setCategoryFilter(category || "All categories");
    setLocationFilter("");
    setMaxPrice("");
    setQuery("");
    setSubmittedQuery("");
    setPage("Search results");
    setMobileNav(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleSaved = (id: string) => {
    const exists = saved.includes(id);
    setSaved((current) => exists ? current.filter((item) => item !== id) : [...current, id]);
    notify(exists ? "Removed from saved services" : "Saved for later");
  };

  const submitApplication = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!dialog) return;
    const application: Application = {
      id: `APP-${Math.floor(24000 + Math.random() * 7000)}`,
      service: dialog.service.name,
      domain: dialog.service.domain,
      date: new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date()),
      status: "Draft · not submitted",
    };
    setApplications((current) => [application, ...current]);
    setDialog(null);
    navigate("My Applications");
    notify("Application draft saved. It has not been submitted to the provider.");
  };

  const submitBooking = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!dialog) return;
    const form = new FormData(event.currentTarget);
    const booking: Booking = {
      id: `BK-${Math.floor(1000 + Math.random() * 8000)}`,
      provider: dialog.service.provider,
      date: String(form.get("date") || "Date to confirm"),
      time: String(form.get("time") || "Time to confirm"),
      status: "Request pending · not confirmed",
    };
    setBookings((current) => [booking, ...current]);
    setDialog(null);
    navigate("My Bookings");
    notify("Appointment request saved. The provider has not confirmed this booking.");
  };

  const addService = (event: FormEvent<HTMLFormElement>, reviewRequired: boolean) => {
    event.preventDefault();
    const cleanName = newServiceName.trim();
    if (!cleanName || !newServiceDescription.trim()) {
      notify("Add a service name and description to continue.");
      return;
    }
    const record: Service & { approvalStatus?: string } = {
      id: `custom-${Date.now()}`,
      name: cleanName,
      domain: newServiceDomain,
      category: newServiceCategory,
      provider: role === "admin" ? "OneHub admin" : `${profile.name} · provider`,
      description: newServiceDescription.trim(),
      eligibility: "Confirm details with the provider",
      availability: "Provider confirmation required",
      price: Math.max(0, Number(newServicePrice) || 0),
      priceLabel: Number(newServicePrice) > 0 ? `${currency.format(Number(newServicePrice))} · provider supplied` : "Contact provider",
      location: profile.location || "Location not provided",
      source: reviewRequired ? "Provider submission · pending verification" : "Admin-created listing",
      updated: new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date()),
      icon: "book",
      approvalStatus: reviewRequired ? "Pending review" : "Approved",
    };
    setAllServices((current) => [record, ...current]);
    setNewServiceName("");
    setNewServiceDescription("");
    notify(reviewRequired ? "Submitted for admin review; it is not publicly visible." : "Service created.");
  };

  const approveService = (id: string) => {
    setAllServices((current) => current.map((service) => service.id === id ? { ...service, approvalStatus: "Approved", source: "Provider supplied · verify before relying" } : service));
    notify("Listing approved for the demo directory.");
  };

  const handleUpload = (event: FormEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      notify("For this browser-only demo, choose a file under 1.5 MB.");
      event.currentTarget.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        notify("This file could not be read.");
        return;
      }
      const document: DocumentItem = {
        id: `doc-${Date.now()}`,
        name: file.name,
        category: file.type || "File",
        size: file.size,
        dataUrl: reader.result,
        added: new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date()),
      };
      setDocuments((current) => [document, ...current]);
      notify("Document saved in this browser only. It has not been uploaded to a server.");
    };
    reader.onerror = () => notify("The file could not be read.");
    reader.readAsDataURL(file);
    event.currentTarget.value = "";
  };

  const submitProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setProfile({
      name: String(form.get("name") || "OneHub member"),
      email: String(form.get("email") || ""),
      phone: String(form.get("phone") || ""),
      location: String(form.get("location") || ""),
      education: String(form.get("education") || ""),
      interests: String(form.get("interests") || ""),
      language: String(form.get("language") || "English"),
    });
    notify("Profile saved on this device.");
  };

  const askAssistant = async (message: string) => {
    const requestId = ++assistantRequestId.current;
    const cleanMessage = message.trim();
    setAssistantPrompt(cleanMessage);
    setAssistantAsked(true);
    setAssistantError("");
    setAssistantAnswer("");
    setAssistantServiceIds([]);
    setAssistantCacheStatus("not_configured");
    if (!cleanMessage) {
      setAssistantError("Enter a question to get started.");
      return;
    }
    if (cleanMessage.length > 1500) {
      setAssistantError("Keep your question under 1,500 characters.");
      return;
    }
    if (!supabaseUrl || !supabasePublishableKey) {
      setAssistantMode("local");
      setAssistantAnswer("Gemini is not configured for this deployment yet. Showing locally matched sample listings only.");
      setAssistantCacheStatus("not_configured");
      return;
    }

    setAssistantLoading(true);
    try {
      const response = await fetch(`${supabaseUrl}/functions/v1/assistant`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: supabasePublishableKey,
          Authorization: `Bearer ${supabasePublishableKey}`,
        },
        body: JSON.stringify({
          message: cleanMessage,
          services: visibleServices.slice(0, 40).map(({ id, name, domain, category, provider, description, eligibility, availability, source }) => ({
            id, name, domain, category, provider, description, eligibility, availability, source,
          })),
        }),
      });
      if (!response.ok) {
        throw new Error(`Gemini request failed (HTTP ${response.status}). Check the Edge Function deployment and Gemini secret.`);
      }
      const result: unknown = await response.json();
      if (!result || typeof result !== "object" || !("answer" in result) || typeof result.answer !== "string" || !("serviceIds" in result) || !Array.isArray(result.serviceIds)) {
        throw new Error("The assistant returned an unexpected response. Try again in a moment.");
      }
      if (requestId !== assistantRequestId.current) return;
      const allowedIds = new Set(visibleServices.map((service) => service.id));
      setAssistantAnswer(result.answer);
      setAssistantServiceIds(result.serviceIds.filter((id): id is string => typeof id === "string" && allowedIds.has(id)).slice(0, 3));
      const cacheStatus = "cacheStatus" in result ? result.cacheStatus : undefined;
      setAssistantCacheStatus(cacheStatus === "hit" || cacheStatus === "saved" || cacheStatus === "not_configured" ? cacheStatus : "not_saved");
      setAssistantMode("gemini");
    } catch (error) {
      if (requestId !== assistantRequestId.current) return;
      setAssistantMode("gemini");
      setAssistantError(error instanceof Error ? error.message : "The assistant request failed. Try again.");
    } finally {
      if (requestId === assistantRequestId.current) setAssistantLoading(false);
    }
  };

  useEffect(() => {
    if (page !== "Search results" || searchSubmission === handledSearchSubmission.current) return;
    handledSearchSubmission.current = searchSubmission;
    if (submittedQuery && searchResults.length === 0) {
      void askAssistant(submittedQuery);
    }
  }, [askAssistant, page, searchResults.length, searchSubmission, submittedQuery]);

  const appContent = () => {
    if (page === "Overview") return <Overview profile={profile} services={visibleServices} savedCount={saved.length} applications={applications} bookings={bookings} onNavigate={navigate} onExplore={submitSearch} onService={(service) => setDialog({ service, type: "details" })} saved={saved} onToggleSaved={toggleSaved} />;
    if (page === "Explore Domains") return <ExploreDomains services={visibleServices} onNavigate={navigate} />;
    if (domainNames.includes(page as Domain)) return <DomainPage domain={page as Domain} items={visibleServices.filter((service) => service.domain === page)} onService={(service) => setDialog({ service, type: "details" })} onFeatureSearch={exploreFeature} emi={{ emiPrincipal, emiRate, emiYears, setEmiPrincipal, setEmiRate, setEmiYears, emi, totalPayment }} budget={budget} setBudget={setBudget} marketFilter={marketFilter} setMarketFilter={setMarketFilter} saved={saved} onToggleSaved={toggleSaved} />;
    if (page === "Search results") return <SearchPage results={searchResults} categories={[...new Set(visibleServices.map((service) => service.category))].sort()} query={submittedQuery} domainFilter={domainFilter} setDomainFilter={setDomainFilter} categoryFilter={categoryFilter} setCategoryFilter={setCategoryFilter} locationFilter={locationFilter} setLocationFilter={setLocationFilter} maxPrice={maxPrice} setMaxPrice={setMaxPrice} onService={(service) => setDialog({ service, type: "details" })} saved={saved} onToggleSaved={toggleSaved} assistantAsked={assistantAsked} assistantAnswer={assistantAnswer} assistantServiceIds={assistantServiceIds} assistantLoading={assistantLoading} assistantError={assistantError} assistantMode={assistantMode} assistantCacheStatus={assistantCacheStatus} items={visibleServices} onAssistantOpen={() => navigate("AI Assistant")} />;
    if (page === "Saved Services") return <CollectionPage title="Saved services" description="Your shortlist across every OneHub domain." items={visibleServices.filter((service) => saved.includes(service.id))} empty="Services you save will show up here." onService={(service) => setDialog({ service, type: "details" })} saved={saved} onToggleSaved={toggleSaved} />;
    if (page === "My Applications") return <ApplicationsPage applications={applications} onRemove={(id) => { setApplications((current) => current.filter((app) => app.id !== id)); notify("Draft removed."); }} />;
    if (page === "My Bookings") return <BookingsPage bookings={bookings} onCancel={(id) => { setBookings((current) => current.map((booking) => booking.id === id ? { ...booking, status: "Cancellation requested" } : booking)); notify("Cancellation request saved. Contact the provider directly to confirm."); }} />;
    if (page === "My Transactions") return <TransactionsPage />;
    if (page === "Notifications") return <NotificationsPage />;
    if (page === "My Documents") return <DocumentsPage documents={documents} uploadRef={uploadRef} onDelete={(id) => { setDocuments((current) => current.filter((document) => document.id !== id)); notify("Document deleted from this browser."); }} />;
    if (page === "AI Assistant") return <AssistantPage profileName={profile.name.split(" ")[0]} prompt={assistantPrompt} setPrompt={setAssistantPrompt} asked={assistantAsked} answer={assistantAnswer} serviceIds={assistantServiceIds} loading={assistantLoading} error={assistantError} mode={assistantMode} cacheStatus={assistantCacheStatus} geminiConfigured={Boolean(supabaseUrl && supabasePublishableKey)} onAsk={askAssistant} items={visibleServices} onService={(service) => setDialog({ service, type: "details" })} />;
    if (page === "Settings") return <SettingsPage profile={profile} role={role} setRole={(nextRole) => { setRole(nextRole); notify(`Demo view switched to ${nextRole}. This is not a permission boundary.`); }} theme={theme} onThemeChange={setTheme} onSubmit={submitProfile} onNavigate={navigate} />;
    if (page === "Admin dashboard") return <AdminPage services={allServices} onApprove={approveService} onDelete={(id) => { setAllServices((current) => current.filter((service) => service.id !== id)); notify("Listing removed from the demo directory."); }} onServiceCreate={(event) => addService(event, false)} values={{ newServiceName, setNewServiceName, newServiceDomain, setNewServiceDomain, newServiceDescription, setNewServiceDescription, newServicePrice, setNewServicePrice, newServiceCategory, setNewServiceCategory }} />;
    if (page === "Provider dashboard") return <ProviderPage services={allServices.filter((service) => service.provider === `${profile.name} · provider`)} onServiceCreate={(event) => addService(event, true)} values={{ newServiceName, setNewServiceName, newServiceDomain, setNewServiceDomain, newServiceDescription, setNewServiceDescription, newServicePrice, setNewServicePrice, newServiceCategory, setNewServiceCategory }} />;
    return null;
  };

  return (
    <div className="app-shell" data-theme={theme}>
      {mobileNav && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><span>o</span></div>
          <div><div className="brand-name">onehub<span>.</span></div><div className="brand-sub">CONNECTED SERVICES</div></div>
          <button className="icon-button mobile-close" aria-label="Close menu" onClick={() => setMobileNav(false)}><X size={18} /></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-groups" aria-label="Main navigation">
          {navGroups.map((group, index) => (
            <div className="nav-group" key={index}>
              {group.map((label) => {
                const IconComponent = pageIcons[label];
                return <button key={label} className={`nav-item ${page === label ? "nav-active" : ""}`} onClick={() => navigate(label as AppPage)}><IconComponent size={18} strokeWidth={1.8} /><span>{label}</span>{label === "Notifications" && <span className="nav-count">2</span>}</button>;
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><div><strong>Need a hand?</strong><span>Visit the help center</span></div><ChevronRight size={16} className="help-arrow" /></div>
          <button className="sidebar-profile" onClick={() => { navigate("Settings"); }}>
            <div className="avatar">{profile.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</div>
            <div className="profile-brief"><strong>{profile.name}</strong><span>{role === "member" ? "Member account" : `Demo ${role} view`}</span></div>
            <Settings size={16} className="profile-settings" />
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open menu" onClick={() => setMobileNav(true)}><Menu size={20} /></button>
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={15} /><strong>{page}</strong></div>
          <form className="top-search" onSubmit={runSearch}>
            <Search size={17} />
            <input aria-label="Search all services" title="Unmatched searches may be sent to AI and cached. Avoid personal details." value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search services or ask a question..." />
            <kbd>⌘ K</kbd>
          </form>
          <div className="top-actions">
            <button className="icon-button theme-toggle" type="button" onClick={() => setTheme((current) => current === "light" ? "dark" : "light")} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`} aria-pressed={theme === "dark"} title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}>{theme === "light" ? <Moon size={18} /> : <Sun size={18} />}</button>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => navigate("Notifications")}><Bell size={19} /><i /></button>
            <div className="profile-menu-wrap">
              <button className="top-profile" onClick={() => setProfileMenu((open) => !open)} aria-expanded={profileMenu}>
                <div className="avatar avatar-small">{profile.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</div><span className="top-profile-name">{profile.name.split(" ")[0]}</span><ChevronDown size={15} />
              </button>
              {profileMenu && <div className="profile-dropdown"><div className="dropdown-heading">{profile.email}<small>Browser-only demo session</small></div><button onClick={() => navigate("Settings")}><Settings size={16} /> Profile & settings</button><button onClick={() => { setAuthDialog(true); setProfileMenu(false); }}><LogOut size={16} /> Sign in / create demo profile</button><div className="dropdown-note">No password or account is sent to a server.</div></div>}
            </div>
          </div>
        </header>
        <main className="page-content">
          <div className="demo-banner"><span className="demo-dot" /> Demo environment <span>Sample listings · Local-only data · No real bookings, applications or payments</span></div>
          {storageError && <div className="storage-warning" role="alert">Browser storage is unavailable or full. Changes may not persist after you leave this page.</div>}
          {appContent()}
        </main>
        <footer className="site-footer"><span>© 2026 OneHub</span><span>Everything important. One connected experience.</span><button onClick={() => notify("This demo has no live integrations or verified providers.")}>About this demo</button></footer>
      </div>

      {page !== "AI Assistant" && <button className="assistant-launcher" onClick={() => navigate("AI Assistant")}><MessageCircle size={17} /><span>Ask OneHub</span></button>}
      {dialog && <ServiceDialog dialog={dialog} onClose={() => setDialog(null)} onApply={submitApplication} onBook={submitBooking} onNotify={notify} onApplyStart={(service) => setDialog({ service, type: "apply" })} onBookStart={(service) => setDialog({ service, type: "book" })} saved={saved} onToggleSaved={toggleSaved} />}
      {authDialog && <AuthDialog profile={profile} onClose={() => setAuthDialog(false)} onSave={(name, email) => { setProfile((current) => ({ ...current, name, email })); setAuthDialog(false); notify("Demo profile saved on this device."); }} />}
      {toast && <div className="toast"><CheckCircle2 size={18} />{toast}</div>}
      <input ref={uploadRef} className="sr-only" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx" onChange={handleUpload} aria-label="Upload a private document" />
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function Overview({ profile, services, savedCount, applications, bookings, onNavigate, onExplore, onService, saved, onToggleSaved }: {
  profile: Profile; services: Service[]; savedCount: number; applications: Application[]; bookings: Booking[];
  onNavigate: (page: AppPage) => void; onExplore: (term: string) => void; onService: (service: Service) => void;
  saved: string[]; onToggleSaved: (id: string) => void;
}) {
  const featured = services.filter((service) => service.featured);
  return <>
    <section className="hero-panel">
      <div className="hero-copy"><div className="hero-kicker"><span className="sparkle">✳</span> YOUR WORLD, IN ONE PLACE</div><h1>Everything important.<br /><span>One connected experience.</span></h1><p>Discover services, opportunities, information, and tools across multiple domains through one intelligent platform.</p>
        <form className="hero-search" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); onExplore(String(data.get("hero-query") || "")); }}>
          <Search size={19} /><input name="hero-query" placeholder="What are you looking for today?" aria-label="Search OneHub" /><button type="submit">Search <ArrowRight size={16} /></button>
        </form><div className="hero-hints"><span>Try</span>{["engineering scholarships", "affordable checkups", "student loans"].map((item) => <button key={item} onClick={() => onExplore(item)}>{item}</button>)}</div><p className="hero-search-note">When configured, unmatched searches may be sent to AI and the answer saved in a shared cache. The original query is not stored; avoid personal details.</p>
      </div>
      <div className="hero-art" aria-hidden="true"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-center"><span>one</span><small>connected</small></div><div className="orbit-node node-education"><GraduationCap size={19} /></div><div className="orbit-node node-finance"><Wallet size={19} /></div><div className="orbit-node node-health"><HeartPulse size={19} /></div><div className="orbit-node node-agri"><Sprout size={19} /></div><div className="hero-spark spark-one">✦</div><div className="hero-spark spark-two">✧</div></div>
      <div className="hero-footnote"><span><Check size={14} /> One place to explore</span><span><Check size={14} /> You stay in control</span><span><Check size={14} /> Clear about what’s verified</span></div>
    </section>

    <div className="welcome-row"><div><div className="eyebrow">YOUR OVERVIEW</div><h2>Good morning, {profile.name.split(" ")[0]} <span className="wave">✦</span></h2><p>Here’s what’s happening across your OneHub today.</p></div><button className="button button-outline" onClick={() => onNavigate("Explore Domains")}>Explore all domains <ArrowRight size={16} /></button></div>
    <section className="domain-grid">
      {domainNames.map((domain) => {
        const info = domainInfo[domain]; const IconComponent = pageIcons[domain];
        const listingCount = services.filter((service) => service.domain === domain).length;
        return <button className={`domain-card ${domainClass[domain]}`} key={domain} onClick={() => onNavigate(domain)}>
          <div className="domain-card-top"><div className="domain-icon"><IconComponent size={21} /></div><ArrowUpRight size={17} className="domain-arrow" /></div>
          <h3>{domain}</h3><p>{info.description}</p><div className="domain-card-bottom"><span>{listingCount} sample {listingCount === 1 ? "listing" : "listings"}</span><span className="domain-pill">Explore <ArrowRight size={13} /></span></div>
        </button>;
      })}
    </section>

    <section className="section-block">
      <div className="section-heading"><div><div className="eyebrow">A QUICK LOOK</div><h2>Your activity</h2></div><span className="last-updated">Updated just now</span></div>
      <div className="stats-grid">
        <button className="stat-card" onClick={() => onNavigate("Saved Services")}><div className="stat-icon stat-violet"><Award size={18} /></div><span className="stat-label">Saved services</span><strong>{savedCount.toString().padStart(2, "0")}</strong><span className="stat-foot">In your shortlist <ArrowRight size={13} /></span></button>
        <button className="stat-card" onClick={() => onNavigate("My Applications")}><div className="stat-icon stat-blue"><FileText size={18} /></div><span className="stat-label">Applications</span><strong>{applications.length.toString().padStart(2, "0")}</strong><span className="stat-foot">Drafts & in progress <ArrowRight size={13} /></span></button>
        <button className="stat-card" onClick={() => onNavigate("My Bookings")}><div className="stat-icon stat-rose"><CalendarDays size={18} /></div><span className="stat-label">Booking requests</span><strong>{bookings.length.toString().padStart(2, "0")}</strong><span className="stat-foot">Provider confirmation needed <ArrowRight size={13} /></span></button>
        <button className="stat-card" onClick={() => onNavigate("My Transactions")}><div className="stat-icon stat-green"><Landmark size={18} /></div><span className="stat-label">Transactions</span><strong>00</strong><span className="stat-foot">No real payments in demo <ArrowRight size={13} /></span></button>
      </div>
    </section>

    <section className="section-block">
      <div className="section-heading"><div><div className="eyebrow">PICKED FOR YOU</div><h2>Worth exploring</h2></div><button className="text-button" onClick={() => onNavigate("Explore Domains")}>View all <ArrowRight size={15} /></button></div>
      <div className="service-grid">{featured.slice(0, 4).map((service) => <ServiceCard key={service.id} service={service} onOpen={onService} saved={saved.includes(service.id)} onToggleSaved={onToggleSaved} />)}</div>
    </section>

    <section className="bottom-grid">
      <div className="content-card mini-list-card"><div className="section-heading"><div><div className="eyebrow">KEEP MOVING</div><h3>Continue where you left off</h3></div><button className="text-button" onClick={() => onNavigate("My Applications")}>View all</button></div>
        {applications.length === 0 ? <EmptyState title="No applications yet" body="Explore education opportunities to get started." /> : applications.slice(0, 2).map((app) => <div className="mini-list-row" key={app.id}><div className="mini-row-icon domain-blue"><FileText size={18} /></div><div className="mini-row-copy"><strong>{app.service}</strong><span>{app.id} · {app.date}</span></div><StatusBadge status={app.status} /></div>)}
      </div>
      <div className="content-card tip-card"><div className="tip-badge"><Activity size={17} /></div><div className="eyebrow">ONEHUB TIP</div><h3>Small steps, real progress.</h3><p>Save a service to compare it later, or update your profile to make discovery more relevant.</p><button className="text-button" onClick={() => onNavigate("Settings")}>Complete your profile <ArrowRight size={15} /></button></div>
    </section>
  </>;
}

function ExploreDomains({ services, onNavigate }: { services: Service[]; onNavigate: (page: AppPage) => void }) {
  return <><PageHeading eyebrow="DISCOVER ONEHUB" title="Explore domains" description="Four connected areas, designed around the things that matter in everyday life." />
    <div className="explore-intro"><div className="intro-symbol"><Search size={22} /></div><div><strong>Not sure where to start?</strong><p>Use the search bar above to find scholarships, checkups, loan guides, crop resources and more.</p></div></div>
    <div className="explore-domain-grid">{domainNames.map((domain) => { const IconComponent = pageIcons[domain]; const count = services.filter((service) => service.domain === domain).length; return <button key={domain} className={`explore-domain-card ${domainClass[domain]}`} onClick={() => onNavigate(domain)}><div className="explore-domain-top"><div className="domain-icon"><IconComponent size={22} /></div><ArrowUpRight size={18} /></div><h2>{domain}</h2><p>{domainInfo[domain].description}</p><div className="explore-meta">{count} sample {count === 1 ? "listing" : "listings"}<span>Explore domain <ArrowRight size={14} /></span></div></button>; })}</div>
    <div className="trust-strip"><ShieldCheck size={20} /><div><strong>Know what you’re looking at</strong><span>Sample listings are clearly marked. Always verify provider details and official requirements before acting.</span></div></div>
  </>;
}

function DomainPage({ domain, items, onService, onFeatureSearch, emi, budget, setBudget, marketFilter, setMarketFilter, saved, onToggleSaved }: {
  domain: Domain; items: Service[]; onService: (service: Service) => void; onFeatureSearch: (domain: Domain, category: string) => void;
  emi: { emiPrincipal: string; emiRate: string; emiYears: string; setEmiPrincipal: (value: string) => void; setEmiRate: (value: string) => void; setEmiYears: (value: string) => void; emi: number; totalPayment: number };
  budget: BudgetPlan; setBudget: (value: BudgetPlan | ((current: BudgetPlan) => BudgetPlan)) => void;
  marketFilter: string; setMarketFilter: (value: string) => void;
  saved: string[]; onToggleSaved: (id: string) => void;
}) {
  const info = domainInfo[domain];
  const IconComponent = pageIcons[domain];
  const domainClasses = domainClass[domain];
  return <>
    <div className={`domain-hero ${domainClasses}`}><div className="domain-hero-icon"><IconComponent size={24} /></div><div><div className="eyebrow">{domain.toUpperCase()} HUB</div><h1>{domain}, made easier.</h1><p>{info.description}</p></div><div className="domain-hero-side"><span>{items.length} sample {items.length === 1 ? "listing" : "listings"}</span><span>OneHub sample directory</span></div></div>
    <div className="domain-feature-row">{domainFeatures[domain].map((label, index) => <button key={label} onClick={() => {
      if (domain === "Finance" && index === 0) document.getElementById("budget-tool")?.scrollIntoView({ behavior: "smooth" });
      else if (domain === "Finance" && index === 3) document.getElementById("emi-tool")?.scrollIntoView({ behavior: "smooth" });
      else if (domain === "Agriculture" && index === 0) { setMarketFilter(""); document.getElementById("market-snapshot")?.scrollIntoView({ behavior: "smooth" }); }
      else onFeatureSearch(domain, featureCategories[domain][index]);
    }}><span className={`feature-dot dot-${index}`} />{label}<ArrowRight size={14} /></button>)}</div>
    {domain === "Agriculture" && <section className="section-block market-section" id="market-snapshot"><div className="section-heading"><div><div className="eyebrow">MARKET SNAPSHOT</div><h2>Mandi prices</h2></div><span className="sample-chip">Sample data · not live</span></div><label className="market-filter"><Search size={16} /><input value={marketFilter} onChange={(event) => setMarketFilter(event.target.value)} placeholder="Filter by crop or market" aria-label="Filter mandi prices by crop or market" /></label><div className="table-scroll"><table className="data-table"><thead><tr><th>Crop</th><th>Market</th><th>Min price / qtl</th><th>Max price / qtl</th><th>Modal price / qtl</th><th>Updated</th></tr></thead><tbody>{marketPrices.filter((row) => !marketFilter || row.crop.toLowerCase().includes(marketFilter.toLowerCase()) || row.market.toLowerCase().includes(marketFilter.toLowerCase())).map((row) => <tr key={row.crop}><td><strong>{row.crop}</strong></td><td>{row.market}</td><td>{currency.format(row.minimum)}</td><td>{currency.format(row.maximum)}</td><td><strong>{currency.format(row.modal)}</strong></td><td>{row.updated}</td></tr>)}</tbody></table></div>{marketPrices.every((row) => !row.crop.toLowerCase().includes(marketFilter.toLowerCase()) && !row.market.toLowerCase().includes(marketFilter.toLowerCase())) && <EmptyState title="No market rows match" body="Try another crop or market name." />}<p className="table-note">Illustrative values only. Check your local mandi or official market source before making decisions.</p></section>}
    {domain === "Finance" && <BudgetPlanner budget={budget} setBudget={setBudget} />}
    {domain === "Finance" && <section className="section-block" id="emi-tool"><div className="section-heading"><div><div className="eyebrow">PLAN WITH CLARITY</div><h2>EMI calculator</h2></div><span className="sample-chip">Illustrative estimate</span></div><div className="calculator-card"><div className="calculator-fields"><label>Loan amount <div className="input-prefix"><span>₹</span><input type="number" min="1" value={emi.emiPrincipal} onChange={(event) => emi.setEmiPrincipal(event.target.value)} /></div></label><label>Annual interest rate <div className="input-suffix"><input type="number" min="0" max="60" step="0.1" value={emi.emiRate} onChange={(event) => emi.setEmiRate(event.target.value)} /><span>%</span></div></label><label>Loan term <div className="input-suffix"><input type="number" min="1" max="40" value={emi.emiYears} onChange={(event) => emi.setEmiYears(event.target.value)} /><span>years</span></div></label></div><div className="emi-result"><span>Estimated monthly EMI</span><strong>{currency.format(emi.emi || 0)}</strong><div><span>Total interest</span><b>{currency.format(Math.max(0, emi.totalPayment - Number(emi.emiPrincipal)))}</b></div><div><span>Total repayment</span><b>{currency.format(emi.totalPayment || 0)}</b></div></div><p className="table-note">For learning only; actual lender terms, fees and repayment amounts may differ.</p></div></section>}
    <section className="section-block"><div className="section-heading"><div><div className="eyebrow">DISCOVER</div><h2>{domain === "Education" ? "Opportunities to explore" : domain === "Finance" ? "Tools and guides" : domain === "Healthcare" ? "Care near you" : "Resources and listings"}</h2></div><span className="last-updated">{items.length} listings</span></div><div className="service-grid">{items.map((service) => <ServiceCard key={service.id} service={service} onOpen={onService} saved={saved.includes(service.id)} onToggleSaved={onToggleSaved} />)}</div>{items.length === 0 && <EmptyState title="More listings are on the way" body="Try exploring another domain or using universal search." />}</section>
    {domain === "Healthcare" && <div className="health-note"><ShieldCheck size={18} /><span>OneHub does not provide medical advice. Sample providers and appointment times are not verified; contact a qualified healthcare professional for care.</span></div>}
    {domain === "Education" && <div className="health-note"><FileText size={18} /><span>Requirements and deadlines can change. Confirm eligibility and submission instructions with the official scholarship or institution before applying.</span></div>}
  </>;
}

function BudgetPlanner({ budget, setBudget }: { budget: BudgetPlan; setBudget: (value: BudgetPlan | ((current: BudgetPlan) => BudgetPlan)) => void }) {
  const categories: Array<{ key: keyof BudgetPlan["categories"]; label: string }> = [
    { key: "housing", label: "Housing" },
    { key: "food", label: "Food & groceries" },
    { key: "transport", label: "Transport" },
    { key: "education", label: "Education" },
    { key: "other", label: "Other spending" },
  ];
  const income = Math.max(0, Number(budget.income) || 0);
  const planned = Object.values(budget.categories).reduce((total, amount) => total + Math.max(0, Number(amount) || 0), 0);
  const balance = income - planned;
  return <section className="section-block" id="budget-tool">
    <div className="section-heading"><div><div className="eyebrow">PLAN YOUR MONTH</div><h2>Budget planner</h2></div><span className="sample-chip">Saved on this device</span></div>
    <div className="calculator-card">
      <div className="calculator-fields budget-fields">
        <label>Monthly take-home income <div className="input-prefix"><span>₹</span><input type="number" min="0" value={budget.income} onChange={(event) => setBudget((current) => ({ ...current, income: event.target.value }))} /></div></label>
        {categories.map(({ key, label }) => <label key={key}>{label} <div className="input-prefix"><span>₹</span><input type="number" min="0" value={budget.categories[key]} onChange={(event) => setBudget((current) => ({ ...current, categories: { ...current.categories, [key]: event.target.value } }))} /></div></label>)}
      </div>
      <div className={`budget-result ${balance < 0 ? "budget-result-over" : ""}`}>
        <div><span>Estimated remaining</span><strong>{currency.format(balance)}</strong></div>
        <div><span>Planned expenses</span><strong>{currency.format(planned)}</strong></div>
        <p>{balance < 0 ? `Your planned expenses exceed income by ${currency.format(Math.abs(balance))}.` : `${currency.format(balance)} remains after your planned expenses.`} For personal planning only, not financial advice.</p>
      </div>
    </div>
  </section>;
}

function assistantCacheMessage(status: AssistantCacheStatus) {
  if (status === "hit") return "Loaded from OneHub’s shared answer cache.";
  if (status === "saved") return "Saved in OneHub’s shared answer cache for future searches.";
  if (status === "not_saved") return "Generated, but not saved to the shared cache.";
  return "Only sample listings are available until Gemini is configured.";
}

function SearchPage({ results, categories, query, domainFilter, setDomainFilter, categoryFilter, setCategoryFilter, locationFilter, setLocationFilter, maxPrice, setMaxPrice, onService, saved, onToggleSaved, assistantAsked, assistantAnswer, assistantServiceIds, assistantLoading, assistantError, assistantMode, assistantCacheStatus, items, onAssistantOpen }: {
  results: Service[]; query: string; domainFilter: string; setDomainFilter: (value: string) => void;
  categories: string[];
  categoryFilter: string; setCategoryFilter: (value: string) => void; locationFilter: string; setLocationFilter: (value: string) => void;
  maxPrice: string; setMaxPrice: (value: string) => void; onService: (service: Service) => void;
  saved: string[]; onToggleSaved: (id: string) => void;
  assistantAsked: boolean; assistantAnswer: string; assistantServiceIds: string[]; assistantLoading: boolean; assistantError: string;
  assistantMode: AssistantMode; assistantCacheStatus: AssistantCacheStatus; items: Service[]; onAssistantOpen: () => void;
}) {
  const assistantServices = items.filter((service) => assistantServiceIds.includes(service.id));
  return <><PageHeading eyebrow="UNIVERSAL SEARCH" title={query ? `Results for “${query}”` : "Discover services"} description="Search across education, finance, healthcare and agriculture. When there is no sample match, OneHub can ask its AI assistant for a general answer." />
    <div className="search-layout"><aside className="filter-card"><div className="filter-title"><Filter size={17} /><strong>Filters</strong><button className="text-button" onClick={() => { setDomainFilter("All domains"); setCategoryFilter("All categories"); setLocationFilter(""); setMaxPrice(""); }}>Clear</button></div>
      <label>Domain<select value={domainFilter} onChange={(event) => setDomainFilter(event.target.value)}><option>All domains</option>{domainNames.map((name) => <option key={name}>{name}</option>)}</select></label>
      <label>Category<select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option>All categories</option>{categories.map((name) => <option key={name}>{name}</option>)}</select></label>
      <label>Location<input value={locationFilter} onChange={(event) => setLocationFilter(event.target.value)} placeholder="Any location" /></label>
      <label>Maximum listed price<div className="input-prefix"><span>₹</span><input type="number" min="0" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="Any price" /></div></label>
      <div className="filter-disclaimer"><ShieldCheck size={15} /> Sample records are not verified offers.</div>
    </aside><div><div className="results-top"><span><strong>{results.length}</strong> results</span><div><SlidersHorizontal size={15} /> Most relevant</div></div>
      {results.length ? <div className="results-list">{results.map((service) => <ServiceCard key={service.id} service={service} onOpen={onService} horizontal saved={saved.includes(service.id)} onToggleSaved={onToggleSaved} />)}</div> : assistantAsked ? <section className="content-card search-ai-answer"><div className="eyebrow">ONEHUB AI ASSISTANT</div><h2>{assistantLoading ? "Looking for an answer…" : assistantError ? "Couldn’t complete that search" : "Here’s a starting point"}</h2><p>{assistantLoading ? assistantMode === "gemini" ? "Checking for a saved answer, then asking Gemini if needed." : "Checking the local sample directory." : assistantError || assistantAnswer}</p>{!assistantLoading && !assistantError && <><span className="search-ai-source">{assistantMode === "gemini" ? `AI-generated · ${assistantCacheMessage(assistantCacheStatus)}` : assistantCacheMessage(assistantCacheStatus)}</span>{assistantServices.length > 0 && <div className="assistant-results">{assistantServices.map((service) => <button key={service.id} onClick={() => onService(service)}><span className={`mini-row-icon ${domainClass[service.domain]}`}><Icon name={service.icon} size={16} /></span><span><strong>{service.name}</strong><small>{service.domain} · {service.provider}</small></span><ArrowRight size={15} /></button>)}</div>}</>}{assistantMode === "local" && !assistantLoading && <button className="button button-outline search-ai-followup" onClick={onAssistantOpen}>Open OneHub Assistant <ArrowRight size={15} /></button>}</section> : <EmptyState title="No matches yet" body="Try a different search or clear one of your filters." />}</div></div>
  </>;
}

function ServiceCard({ service, onOpen, horizontal = false, saved = false, onToggleSaved }: { service: Service; onOpen: (service: Service) => void; horizontal?: boolean; saved?: boolean; onToggleSaved?: (id: string) => void }) {
  const domain = service.domain;
  return <article className={`service-card ${horizontal ? "service-horizontal" : ""}`}>
    <div className="service-topline"><span className={`service-domain ${domainClass[domain]}`}>{domain}</span><span className="service-topline-actions"><span className="source-dot" title={service.source} />{onToggleSaved && <button className={`save-button ${saved ? "save-active" : ""}`} onClick={() => onToggleSaved(service.id)} aria-label={saved ? `Remove ${service.name} from saved services` : `Save ${service.name}`} title={saved ? "Remove saved service" : "Save service"}>{saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}</button>}</span></div>
    <div className={`service-icon ${domainClass[domain]}`}><Icon name={service.icon} size={19} /></div>
    <h3>{service.name}</h3><div className="service-provider">{service.provider}</div><p>{service.description}</p>
    <div className="service-facts"><span><CheckCircle2 size={14} />{service.eligibility}</span><span><MapPinIcon />{service.location}</span></div>
    <div className="service-bottom"><div><strong>{service.priceLabel}</strong><span>{service.category} · {service.availability}</span></div><button className="round-arrow" aria-label={`View ${service.name}`} onClick={() => onOpen(service)}><ArrowUpRight size={17} /></button></div>
    <div className="service-source">{service.source} · Updated {service.updated}</div>
  </article>;
}

function MapPinIcon() {
  return <span className="pin-mark" aria-hidden="true">⌖</span>;
}

function CollectionPage({ title, description, items, empty, onService, saved, onToggleSaved }: { title: string; description: string; items: Service[]; empty: string; onService: (service: Service) => void; saved: string[]; onToggleSaved: (id: string) => void }) {
  return <><PageHeading eyebrow="YOUR ONEHUB" title={title} description={description} />{items.length ? <div className="service-grid">{items.map((item) => <ServiceCard key={item.id} service={item} onOpen={onService} saved={saved.includes(item.id)} onToggleSaved={onToggleSaved} />)}</div> : <EmptyState title="Nothing saved yet" body={empty} />}</>;
}

function ApplicationsPage({ applications, onRemove }: { applications: Application[]; onRemove: (id: string) => void }) {
  return <><PageHeading eyebrow="YOUR ONEHUB" title="My applications" description="Track application drafts and any progress you record here. OneHub has not submitted these to external providers." /><div className="content-card">
    {applications.length === 0 ? <EmptyState title="No applications started" body="Browse education opportunities and save an application draft to track it here." /> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Application</th><th>Domain</th><th>Created</th><th>Progress</th><th>Actions</th></tr></thead><tbody>{applications.map((app) => <tr key={app.id}><td><strong>{app.service}</strong><small>{app.id} · OneHub draft</small></td><td><span className={`service-domain ${domainClass[app.domain]}`}>{app.domain}</span></td><td>{app.date}</td><td><StatusBadge status={app.status} /></td><td><button className="table-action" onClick={() => onRemove(app.id)}>Remove draft</button></td></tr>)}</tbody></table></div>}
    <div className="workflow-note"><FileText size={17} /><span><strong>External applications:</strong> A draft here is not an official submission. Follow the provider’s official instructions and submit directly when required.</span></div>
  </div></>;
}

function BookingsPage({ bookings, onCancel }: { bookings: Booking[]; onCancel: (id: string) => void }) {
  return <><PageHeading eyebrow="YOUR ONEHUB" title="My bookings" description="Appointment requests you have recorded. A request is not a confirmed appointment until the provider confirms directly." /><div className="content-card">
    {bookings.length === 0 ? <EmptyState title="No appointment requests" body="Explore healthcare providers and request a sample time to see the tracking flow." /> : bookings.map((booking) => <div className="booking-row" key={booking.id}><div className="booking-calendar"><CalendarDays size={20} /><strong>{booking.date.split(" ")[0]}</strong><span>{booking.date.split(" ").slice(1).join(" ")}</span></div><div className="booking-info"><strong>{booking.provider}</strong><span>{booking.id} · {booking.time}</span><StatusBadge status={booking.status} /></div><button className="button button-outline button-small" disabled={booking.status === "Cancellation requested"} onClick={() => onCancel(booking.id)}>Request cancellation</button></div>)}
    <div className="workflow-note"><CalendarDays size={17} /><span>Demo availability only. Contact the provider directly to confirm, change or cancel any real appointment.</span></div>
  </div></>;
}

function TransactionsPage() {
  return <><PageHeading eyebrow="YOUR ONEHUB" title="My transactions" description="Payment records will appear here when a trusted payment integration is configured." /><div className="content-card transaction-empty"><div className="empty-illustration"><Wallet size={27} /></div><h3>No transactions recorded</h3><p>OneHub demo does not initiate or process payments. No payment has been made.</p><div className="transaction-states"><span>Initiated</span><span>Pending</span><span>Successful</span><span>Failed</span><span>Refunded</span></div></div></>;
}

function NotificationsPage() {
  return <><PageHeading eyebrow="STAY IN THE LOOP" title="Notifications" description="Updates and reminders related to your activity." /><div className="content-card notification-list">
    {[{ icon: FileText, title: "Application draft saved", body: "Your STEM scholarship draft is available in My Applications.", time: "12 Dec · 10:24 AM", color: "stat-blue" }, { icon: ShieldCheck, title: "A quick reminder about sample data", body: "Confirm deadlines, provider details and prices with official sources before taking action.", time: "10 Dec · 9:00 AM", color: "stat-green" }].map((item) => <div className="notification-row" key={item.title}><div className={`stat-icon ${item.color}`}><item.icon size={18} /></div><div><strong>{item.title}</strong><p>{item.body}</p><span>{item.time}</span></div><span className="unread-dot" /></div>)}
  </div></>;
}

function DocumentsPage({ documents, uploadRef, onDelete }: { documents: DocumentItem[]; uploadRef: RefObject<HTMLInputElement>; onDelete: (id: string) => void }) {
  return <><PageHeading eyebrow="PRIVATE TO THIS BROWSER" title="My documents" description="A private document space for your demo. Files stay in this browser’s local storage; they are not securely uploaded or synced." action={<button className="button button-primary" onClick={() => uploadRef.current?.click()}><FileText size={16} /> Upload a document</button>} />
    <div className="privacy-banner"><ShieldCheck size={19} /><div><strong>Browser-only demo storage</strong><p>Do not store sensitive identity or financial documents here. This prototype does not provide encrypted cloud storage, access controls or backups.</p></div></div>
    <div className="content-card">{documents.length === 0 ? <EmptyState title="Your vault is empty" body="Add a small non-sensitive sample file to try the local document flow." action={<button className="button button-outline" onClick={() => uploadRef.current?.click()}>Choose a file</button>} /> : <div className="document-list">{documents.map((document) => <div className="document-row" key={document.id}><div className="document-icon"><FileText size={20} /></div><div className="document-copy"><strong>{document.name}</strong><span>{document.category || "File"} · {formatBytes(document.size)} · Added {document.added}</span></div><a className="table-action" href={document.dataUrl} target="_blank" rel="noreferrer">Preview</a><button className="icon-button delete-icon" aria-label={`Delete ${document.name}`} onClick={() => onDelete(document.id)}><X size={17} /></button></div>)}</div>}</div>
  </>;
}

function AssistantPage({ profileName, prompt, setPrompt, asked, answer, serviceIds, loading, error, mode, cacheStatus, geminiConfigured, onAsk, items, onService }: {
  profileName: string; prompt: string; setPrompt: (value: string) => void; asked: boolean; answer: string;
  serviceIds: string[]; loading: boolean; error: string; mode: AssistantMode; cacheStatus: AssistantCacheStatus; geminiConfigured: boolean;
  onAsk: (message: string) => void; items: Service[]; onService: (service: Service) => void;
}) {
  const effectivePrompt = prompt || "engineering student scholarships";
  const terms = effectivePrompt.toLocaleLowerCase().split(/\W+/).map((term) => term.replace(/s$/, "")).filter((term) => term.length > 2 && !["the", "and", "for", "are", "how", "what", "show", "can", "you", "me"].includes(term));
  const suggestions = items.map((service) => {
    const text = `${service.name} ${service.domain} ${service.category} ${service.provider} ${service.description} ${service.eligibility}`.toLocaleLowerCase();
    const score = terms.reduce((total, term) => total + (text.includes(term) ? 1 : 0), 0)
      + (effectivePrompt.toLocaleLowerCase().includes("engineering") && /stem|technology/i.test(text) ? 1 : 0);
    return { service, score };
  }).filter((result) => result.score > 0).sort((a, b) => b.score - a.score).slice(0, 3).map((result) => result.service);
  const recommendations = mode === "gemini" ? items.filter((service) => serviceIds.includes(service.id)) : suggestions;
  return <><PageHeading eyebrow="ONEHUB GUIDE" title="How can I help you explore?" description="Ask about services or general topics. Gemini can help with new questions when configured; it does not provide verified eligibility or professional advice." />
    <div className="assistant-layout"><div className="assistant-chat content-card"><div className="assistant-brand"><div className="assistant-avatar"><MessageCircle size={20} /></div><div><strong>OneHub guide</strong><span>{geminiConfigured ? "Gemini via Supabase Edge Function" : "Local sample mode · configure Gemini to enable AI"}</span></div><span className={`assistant-mode ${geminiConfigured ? "mode-configured" : ""}`}>{geminiConfigured ? "Gemini" : "Local demo"}</span></div><div className="assistant-message"><div className="assistant-avatar assistant-avatar-small"><MessageCircle size={15} /></div><div><p>Hi {profileName}, I can help you find services and navigate OneHub. What are you looking for?</p><span>OneHub guide · {geminiConfigured ? "Gemini integration" : "sample assistant"}</span></div></div>
      {asked && <><div className="user-message">{effectivePrompt}</div><div className="assistant-message"><div className="assistant-avatar assistant-avatar-small"><MessageCircle size={15} /></div><div className={error ? "assistant-error-message" : ""}><p>{loading ? "Checking the shared cache, then asking Gemini…" : error || answer || (recommendations.length ? "These sample listings may be relevant. Confirm details with the official provider." : "I couldn't find a close match in the sample directory. Try universal search or browse a domain.")}</p><span>{error ? "Request failed · no AI response was generated" : mode === "gemini" ? `AI-generated · ${assistantCacheMessage(cacheStatus)} · verify official details` : "Local directory match · sample data only"}</span>{!loading && !error && recommendations.length > 0 && <div className="assistant-results">{recommendations.map((service) => <button key={service.id} onClick={() => onService(service)}><span className={`mini-row-icon ${domainClass[service.domain]}`}><Icon name={service.icon} size={16} /></span><span><strong>{service.name}</strong><small>{service.domain} · {service.provider}</small></span><ArrowRight size={15} /></button>)}</div>}</div></div></>}
      <form className="assistant-input" onSubmit={(event) => { event.preventDefault(); void onAsk(prompt); }}><input value={prompt} maxLength={1500} onChange={(event) => setPrompt(event.target.value)} placeholder="Ask about services, scholarships, or how to get started..." aria-label="Message the OneHub discovery assistant" /><button aria-label="Send message" type="submit" disabled={loading}><ArrowRight size={17} /></button></form><div className="assistant-disclaimer">AI can be wrong. Do not use for medical diagnosis or financial decisions; verify official information.</div></div>
      <aside className="assistant-side"><div className="content-card"><div className="eyebrow">TRY ASKING</div>{["I'm an engineering student. What can I explore?", "Show me affordable checkup listings", "How do I compare education loans?"].map((item) => <button key={item} onClick={() => onAsk(item)} disabled={loading}>{item}<ArrowUpRight size={15} /></button>)}</div><div className="assistant-trust"><ShieldCheck size={19} /><strong>Grounded, careful discovery</strong><span>When configured, Gemini receives your question and public sample listings, never your profile or documents. The database stores a hash and answer, not the original query. Avoid personal details; verify official sources.</span></div></aside></div>
  </>;
}
function SettingsPage({ profile, role, setRole, theme, onThemeChange, onSubmit, onNavigate }: { profile: Profile; role: Role; setRole: (role: Role) => void; theme: Theme; onThemeChange: (theme: Theme) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onNavigate: (page: AppPage) => void }) {
  return <><PageHeading eyebrow="YOUR ONEHUB" title="Profile & settings" description="Keep your profile useful for discovery. Changes are saved locally in this demo browser." />
    <div className="settings-layout"><form className="content-card settings-form" onSubmit={onSubmit}><div className="settings-card-heading"><div className="avatar avatar-large">{profile.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</div><div><h3>Your profile</h3><span>Personal information</span></div></div>
      <div className="form-grid"><label>Full name<input name="name" defaultValue={profile.name} required /></label><label>Email address<input name="email" type="email" defaultValue={profile.email} /></label><label>Phone number<input name="phone" type="tel" defaultValue={profile.phone} placeholder="+91" /></label><label>Location<input name="location" defaultValue={profile.location} placeholder="City, state" /></label><label>Education<input name="education" defaultValue={profile.education} placeholder="Course or qualification" /></label><label>Preferred language<select name="language" defaultValue={profile.language}><option>English</option><option>Hindi</option><option>Kannada</option><option>Tamil</option></select></label><label className="form-full">Interests<input name="interests" defaultValue={profile.interests} placeholder="Separate interests with commas" /></label></div><button className="button button-primary" type="submit">Save profile <Check size={16} /></button>
    </form>
    <aside className="settings-aside"><div className="content-card appearance-card"><div className="eyebrow">APPEARANCE</div><h3>Choose your theme</h3><p>Light mode is the default. Your choice is saved on this device.</p><div className="theme-options" role="group" aria-label="Color theme"><button className={`theme-option ${theme === "light" ? "theme-option-active" : ""}`} type="button" aria-pressed={theme === "light"} onClick={() => onThemeChange("light")}><Sun size={17} /><span>Light<small>Day</small></span></button><button className={`theme-option ${theme === "dark" ? "theme-option-active" : ""}`} type="button" aria-pressed={theme === "dark"} onClick={() => onThemeChange("dark")}><Moon size={17} /><span>Dark<small>Night</small></span></button></div></div>
    <div className="content-card"><div className="eyebrow">DEMO ROLE VIEW</div><h3>Preview a workspace</h3><p>Role switching is only a UI preview. It does not create access control or protect data.</p><label>Workspace role<select value={role} onChange={(event) => setRole(event.target.value as Role)}><option value="member">Member</option><option value="provider">Provider</option><option value="admin">Admin</option></select></label>{role !== "member" && <button className="button button-outline role-link" onClick={() => onNavigate(role === "admin" ? "Admin dashboard" : "Provider dashboard")}>Open {role} dashboard <ArrowRight size={15} /></button>}</div>
    <div className="privacy-banner privacy-small"><ShieldCheck size={17} /><div><strong>Your data stays on this device</strong><p>This demo does not connect to a backend or sync across devices.</p></div></div></aside></div>
  </>;
}

type ServiceFormValues = { newServiceName: string; setNewServiceName: (value: string) => void; newServiceDomain: Domain; setNewServiceDomain: (value: Domain) => void; newServiceDescription: string; setNewServiceDescription: (value: string) => void; newServicePrice: string; setNewServicePrice: (value: string) => void; newServiceCategory: string; setNewServiceCategory: (value: string) => void };
function ServiceForm({ values, onSubmit, buttonText }: { values: ServiceFormValues; onSubmit: (event: FormEvent<HTMLFormElement>) => void; buttonText: string }) {
  return <form className="service-create-form" onSubmit={onSubmit}><div className="form-grid"><label>Service name<input value={values.newServiceName} onChange={(event) => values.setNewServiceName(event.target.value)} placeholder="e.g. Community coding workshop" required /></label><label>Domain<select value={values.newServiceDomain} onChange={(event) => values.setNewServiceDomain(event.target.value as Domain)}>{domainNames.map((domain) => <option key={domain}>{domain}</option>)}</select></label><label>Category<input value={values.newServiceCategory} onChange={(event) => values.setNewServiceCategory(event.target.value)} required /></label><label>Listed price (₹)<input type="number" min="0" value={values.newServicePrice} onChange={(event) => values.setNewServicePrice(event.target.value)} /></label><label className="form-full">Description<textarea value={values.newServiceDescription} onChange={(event) => values.setNewServiceDescription(event.target.value)} rows={3} placeholder="Describe the service and who it may be for." required /></label></div><button className="button button-primary" type="submit">{buttonText} <ArrowRight size={15} /></button></form>;
}

function AdminPage({ services, onApprove, onDelete, onServiceCreate, values }: { services: (Service & { approvalStatus?: string })[]; onApprove: (id: string) => void; onDelete: (id: string) => void; onServiceCreate: (event: FormEvent<HTMLFormElement>) => void; values: ServiceFormValues }) {
  const pending = services.filter((service) => service.approvalStatus === "Pending review");
  return <><PageHeading eyebrow="ADMIN WORKSPACE · DEMO" title="Admin dashboard" description="A local preview of service moderation and directory management. Changes do not affect a production service." />
    <div className="admin-stats"><div><span>Directory listings</span><strong>{services.length}</strong><small>Sample + local records</small></div><div><span>Pending review</span><strong>{pending.length}</strong><small>Provider submissions</small></div><div><span>Applications</span><strong>1</strong><small>Demo record only</small></div><div><span>Payments</span><strong>0</strong><small>No payments processed</small></div></div>
    <div className="admin-grid"><section className="content-card"><div className="section-heading"><div><div className="eyebrow">REVIEW QUEUE</div><h3>Provider submissions</h3></div><span className="sample-chip">{pending.length} pending</span></div>{pending.length === 0 ? <EmptyState title="Review queue is clear" body="Provider-submitted listings will appear here for moderation." /> : pending.map((service) => <div className="moderation-row" key={service.id}><div><strong>{service.name}</strong><span>{service.domain} · {service.provider}</span><p>{service.description}</p></div><div><button className="button button-primary button-small" onClick={() => onApprove(service.id)}>Approve</button><button className="table-action" onClick={() => onDelete(service.id)}>Reject</button></div></div>)}</section>
    <section className="content-card"><div className="eyebrow">DIRECTORY MANAGEMENT</div><h3>Create a listing</h3><p className="form-help">Admin-created entries are visible in this demo directory. Verify sources before publishing in a live product.</p><ServiceForm values={values} onSubmit={onServiceCreate} buttonText="Create listing" /></section></div>
    <section className="content-card directory-table"><div className="section-heading"><div><div className="eyebrow">CATALOG</div><h3>Service listings</h3></div></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Name</th><th>Domain</th><th>Provider</th><th>Status</th><th>Action</th></tr></thead><tbody>{services.slice(0, 8).map((service) => <tr key={service.id}><td><strong>{service.name}</strong></td><td>{service.domain}</td><td>{service.provider}</td><td><StatusBadge status={service.approvalStatus || "Sample listing"} /></td><td><button className="table-action" onClick={() => onDelete(service.id)}>Remove</button></td></tr>)}</tbody></table></div></section>
  </>;
}

function ProviderPage({ services, onServiceCreate, values }: { services: (Service & { approvalStatus?: string })[]; onServiceCreate: (event: FormEvent<HTMLFormElement>) => void; values: ServiceFormValues }) {
  return <><PageHeading eyebrow="PROVIDER WORKSPACE · DEMO" title="Your provider workspace" description="Submit a service listing for admin review. This preview does not accept real bookings or payments." />
    <div className="provider-banner"><Store size={20} /><div><strong>Listings are reviewed before public visibility</strong><span>Approved providers, availability and transactions are not connected in this demo.</span></div><span className="sample-chip">Provider preview</span></div>
    <div className="admin-grid"><section className="content-card"><div className="eyebrow">YOUR LISTINGS</div><h3>Service submissions</h3>{services.length === 0 ? <EmptyState title="No listings submitted" body="Create a listing to see the moderation status." /> : services.map((service) => <div className="provider-listing" key={service.id}><div className={`mini-row-icon ${domainClass[service.domain]}`}><Icon name={service.icon} size={17} /></div><div><strong>{service.name}</strong><span>{service.domain} · {service.category}</span></div><StatusBadge status={service.approvalStatus || "Pending review"} /></div>)}</section><section className="content-card"><div className="eyebrow">ADD A SERVICE</div><h3>Submit for review</h3><p className="form-help">Only admin-approved submissions appear in the public directory.</p><ServiceForm values={values} onSubmit={onServiceCreate} buttonText="Submit for review" /></section></div>
  </>;
}

function ServiceDialog({ dialog, onClose, onApply, onBook, onNotify, onApplyStart, onBookStart, saved, onToggleSaved }: { dialog: { service: Service; type: "details" | "apply" | "book" }; onClose: () => void; onApply: (event: FormEvent<HTMLFormElement>) => void; onBook: (event: FormEvent<HTMLFormElement>) => void; onNotify: (message: string) => void; onApplyStart: (service: Service) => void; onBookStart: (service: Service) => void; saved: string[]; onToggleSaved: (id: string) => void }) {
  const { service, type } = dialog;
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="icon-button modal-close" onClick={onClose} aria-label="Close dialog"><X size={18} /></button>
    <div className="modal-service-heading"><div className={`service-icon ${domainClass[service.domain]}`}><Icon name={service.icon} size={20} /></div><span className={`service-domain ${domainClass[service.domain]}`}>{service.domain}</span></div>
    {type === "details" && <><h2 id="modal-title">{service.name}</h2><div className="modal-provider">{service.provider} · {service.category}</div><p className="modal-description">{service.description}</p><div className="detail-grid"><div><span>Eligibility / requirements</span><strong>{service.eligibility}</strong></div><div><span>Availability</span><strong>{service.availability}</strong></div><div><span>Price / amount</span><strong>{service.priceLabel}</strong></div><div><span>Location</span><strong>{service.location}</strong></div><div><span>Listing source</span><strong>{service.source}</strong></div><div><span>Last updated</span><strong>{service.updated}</strong></div></div><div className="modal-notice"><ShieldCheck size={17} /><span>This listing is sample information, not a verified offer. Confirm terms with the official provider.</span></div><div className="modal-actions">{service.domain === "Education" && <><button className="button button-primary" onClick={() => onApplyStart(service)}>Start application draft <ArrowRight size={15} /></button><button className="button button-outline" onClick={() => onNotify("No verified external portal is configured for this sample listing.")}>Official portal <ArrowUpRight size={15} /></button></>}{service.domain === "Healthcare" && <button className="button button-primary" onClick={() => onBookStart(service)}>Request an appointment <CalendarDays size={15} /></button>}<button className="button button-outline" onClick={() => onToggleSaved(service.id)}>{saved.includes(service.id) ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}{saved.includes(service.id) ? "Saved" : "Save service"}</button></div></>}
    {type === "apply" && <><div className="eyebrow">EDUCATION · APPLICATION DRAFT</div><h2 id="modal-title">Start an application</h2><p className="modal-description">Create a private OneHub draft for <strong>{service.name}</strong>. This will not submit an application to an institution or scholarship provider.</p><form className="modal-form" onSubmit={onApply}><label>Full name<input name="applicant" required placeholder="Your name" /></label><label>Email address<input name="email" type="email" required placeholder="you@example.com" /></label><label>Education level<select name="education" required><option value="">Select one</option><option>High school</option><option>Undergraduate</option><option>Postgraduate</option><option>Other</option></select></label><label className="consent-check"><input type="checkbox" required />I understand this saves a local draft only and I must verify and apply through the official provider.</label><button className="button button-primary" type="submit">Save application draft <ArrowRight size={15} /></button></form></>}
    {type === "book" && <><div className="eyebrow">HEALTHCARE · APPOINTMENT REQUEST</div><h2 id="modal-title">Request an appointment</h2><p className="modal-description">For {service.name}. Time slots are illustrative and your request is not a confirmed booking.</p><form className="modal-form" onSubmit={onBook}><label>Patient name<input name="patient" required placeholder="Your name" /></label><label>Phone number<input name="phone" type="tel" required placeholder="+91" /></label><label>Preferred date<input name="date" type="date" min={new Date().toISOString().slice(0, 10)} required /></label><label>Preferred time<select name="time" required><option value="">Choose a sample time</option><option>10:30 AM</option><option>12:00 PM</option><option>3:30 PM</option></select></label><label className="consent-check"><input type="checkbox" required />I understand the provider must confirm this request directly.</label><button className="button button-primary" type="submit">Save appointment request <ArrowRight size={15} /></button></form></>}
  </section></div>;
}

function AuthDialog({ profile, onClose, onSave }: { profile: Profile; onClose: () => void; onSave: (name: string, email: string) => void }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title"><button className="icon-button modal-close" onClick={onClose} aria-label="Close dialog"><X size={18} /></button><div className="brand-mark auth-mark"><span>o</span></div><div className="eyebrow">LOCAL DEMO PROFILE</div><h2 id="auth-title">Welcome to OneHub</h2><p className="modal-description">This creates or updates a profile on this device only. It is not a real account or secure authentication.</p><form className="modal-form" onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); onSave(String(form.get("name")), String(form.get("email"))); }}><label>Your name<input name="name" defaultValue={profile.name} required /></label><label>Email address<input name="email" type="email" defaultValue={profile.email} required /></label><button className="button button-primary" type="submit">Continue with demo profile <ArrowRight size={15} /></button></form><div className="auth-local-note"><ShieldCheck size={15} />No password is requested or sent.</div></section></div>;
}

function StatusBadge({ status }: { status: string }) {
  const className = /approved|complete|success/i.test(status) ? "status-green" : /pending|progress|draft|sample/i.test(status) ? "status-amber" : /reject|cancel|failed/i.test(status) ? "status-rose" : "status-neutral";
  return <span className={`status-badge ${className}`}><span />{status}</span>;
}

function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-illustration"><Search size={23} /></div><h3>{title}</h3><p>{body}</p>{action}</div>;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default App;
