import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import type { User } from "firebase/auth";
import { EmptyState } from "./components/EmptyState";
import { ServiceDialog } from "./components/ServiceDialog";
import { pagePaths, pathToPage } from "./config/navigation";
import { searchAliases, searchTokens } from "./config/search";
import { useAuth } from "./contexts/AuthContext";
import { useTheme } from "./contexts/ThemeContext";
import { domainNames, services as initialServices } from "./data/catalog";
import { NotificationsPage } from "./features/notifications/NotificationsPage";
import { AssistantPage } from "./features/aion/AssistantPage";
import { EmergencyPage } from "./features/onesafe/EmergencyPage";
import { firebaseAuth } from "./firebase";
import { useLocalState } from "./hooks/useLocalState";
import { AppLayout } from "./layouts/AppLayout";
import { AdminDashboardPage, ProviderDashboardPage } from "./pages/AdminDashboardPage";
import { ApplicationsPage } from "./pages/ApplicationsPage";
import { AuthPage } from "./pages/AuthPage";
import { BookingsPage } from "./pages/BookingsPage";
import { CollectionPage } from "./pages/CollectionPage";
import { DomainPage } from "./pages/DomainPage";
import { ExploreDomainsPage } from "./pages/ExploreDomainsPage";
import { OverviewPage } from "./pages/OverviewPage";
import { SearchResultsPage } from "./pages/SearchResultsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { TransactionsPage } from "./pages/TransactionsPage";
import { DocumentsPage } from "./pages/DocumentsPage";
import {
  sendAiChatRequest,
  workerBaseUrl,
  type ApiDiagnosticError,
} from "./services/apiClient";
import type {
  AppPage,
  Application,
  AssistantLanguage,
  AssistantMode,
  Booking,
  BudgetPlan,
  DocumentItem,
  Domain,
  ManagedService,
  Profile,
  Role,
  Service,
} from "./types";
import { currency, downloadJson, formatShortDate } from "./utils/format";

function App() {
  const location = useLocation();
  const routerNavigate = useNavigate();
  const {
    user: authUser,
    role: authRole,
    ready: authReady,
    configured: authConfigured,
    statusError: authStatusError,
    signInWithGoogle,
    sendPasswordReset,
    sendVerificationEmail,
    deleteCurrentAccount,
    signOut: firebaseAuthSignOut,
  } = useAuth();
  const { theme, setTheme, toggleTheme } = useTheme();

  const currentPage: AppPage = pathToPage[location.pathname] ?? "Overview";
  const storageScope = authUser ? `account:${authUser.uid}` : "guest";
  const [storageError, setStorageError] = useState(false);
  const storageFailure = useCallback(() => setStorageError(true), []);

  const [mobileNav, setMobileNav] = useState(false);
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [domainFilter, setDomainFilter] = useState("All domains");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [locationFilter, setLocationFilter] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const [saved, setSaved] = useLocalState<string[]>(
    authUser ? `onehub:${storageScope}:saved` : "onehub:saved",
    ["s-scholarship-tech", "s-checkup"],
    storageFailure,
  );
  const [applications, setApplications] = useLocalState<Application[]>(
    authUser ? `onehub:${storageScope}:applications` : "onehub:applications",
    [{ id: "APP-24018", service: "National STEM Scholars Program", domain: "Education", date: "12 Dec 2026", status: "In progress" }],
    storageFailure,
  );
  const [bookings, setBookings] = useLocalState<Booking[]>(
    authUser ? `onehub:${storageScope}:bookings` : "onehub:bookings",
    [{ id: "BK-1032", provider: "Demo Community Clinic", date: "22 Dec 2026", time: "10:30 AM", status: "Request pending" }],
    storageFailure,
  );
  const [documents, setDocuments] = useLocalState<DocumentItem[]>(
    authUser ? `onehub:${storageScope}:documents` : "onehub:documents",
    [],
    storageFailure,
  );
  const [profile, setProfile] = useLocalState<Profile>(
    authUser ? `onehub:${storageScope}:profile` : "onehub:profile",
    {
      name: "OneHub Member",
      email: "",
      phone: "",
      location: "Bengaluru, Karnataka",
      education: "Undergraduate · Engineering",
      interests: "Technology, scholarships, personal finance",
      language: "English",
    },
    storageFailure,
  );
  const [demoRole, setDemoRole] = useLocalState<Role>("onehub:role", "member", storageFailure);
  const [allServices, setAllServices] = useLocalState<ManagedService[]>("onehub:services", initialServices, storageFailure);
  const [budget, setBudget] = useLocalState<BudgetPlan>(
    authUser ? `onehub:${storageScope}:budget` : "onehub:budget",
    {
      income: "45000",
      categories: { housing: "15000", food: "8000", transport: "3000", education: "4000", other: "5000" },
    },
    storageFailure,
  );

  const [dialog, setDialog] = useState<{ service: Service; type: "details" | "apply" | "book" } | null>(null);
  const [toast, setToast] = useState("");
  const toastTimerRef = useRef<number | null>(null);
  const [profileMenu, setProfileMenu] = useState(false);

  const [assistantPrompt, setAssistantPrompt] = useState("");
  const [assistantSubmittedPrompt, setAssistantSubmittedPrompt] = useState("");
  const [assistantLanguage, setAssistantLanguage] = useState<AssistantLanguage>("English");
  const [assistantAsked, setAssistantAsked] = useState(false);
  const [assistantAnswer, setAssistantAnswer] = useState("");
  const [assistantServiceIds, setAssistantServiceIds] = useState<string[]>([]);
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantError, setAssistantError] = useState("");
  const [assistantErrorDetails, setAssistantErrorDetails] = useState<Partial<ApiDiagnosticError> | null>(null);
  const [assistantMode, setAssistantMode] = useState<AssistantMode>("local");
  const [searchSubmission, setSearchSubmission] = useState(0);
  const handledSearchSubmission = useRef(0);
  const assistantRequestId = useRef(0);

  const [emiPrincipal, setEmiPrincipal] = useState("500000");
  const [emiRate, setEmiRate] = useState("9.5");
  const [emiYears, setEmiYears] = useState("5");
  const [marketFilter, setMarketFilter] = useState("");

  const [newServiceName, setNewServiceName] = useState("");
  const [newServiceDomain, setNewServiceDomain] = useState<Domain>("Education");
  const [newServiceDescription, setNewServiceDescription] = useState("");
  const [newServicePrice, setNewServicePrice] = useState("0");
  const [newServiceCategory, setNewServiceCategory] = useState("Opportunity");
  const uploadRef = useRef<HTMLInputElement>(null);

  const [demoIdentityMigrated, setDemoIdentityMigrated] = useLocalState(
    authUser ? `onehub:${storageScope}:migrations:generic-demo-identity` : "onehub:migrations:generic-demo-identity",
    false,
    storageFailure,
  );
  const [schemeGuideMigrated, setSchemeGuideMigrated] = useLocalState("onehub:migrations:agriculture-scheme-guide", false, storageFailure);
  const [educationCatalogMigrated, setEducationCatalogMigrated] = useLocalState("onehub:migrations:education-resource-catalog-v2", false, storageFailure);

  const activeRole: Role = authUser ? authRole : demoRole;

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(""), 3200);
  }, []);

  useEffect(() => {
    if (!authUser) return;
    setProfile((current) => ({
      ...current,
      name: current.name === "OneHub Member" ? authUser.displayName || current.name : current.name,
      email: authUser.email || current.email,
    }));
  }, [authUser, setProfile]);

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
      setAllServices((current) => (current.some((service) => service.id === schemeGuide.id) ? current : [...current, schemeGuide]));
    }
    setSchemeGuideMigrated(true);
  }, [schemeGuideMigrated, setAllServices, setSchemeGuideMigrated]);

  useEffect(() => {
    if (educationCatalogMigrated) return;
    const newEducationIds = new Set([
      "s-hackathons",
      "s-certificates",
      "s-college-projects",
      "s-sslc-pyq",
      "s-cbse-pyq",
      "s-puc-pyq",
      "s-school-important-questions",
      "s-puc-regulations",
    ]);
    const additions = initialServices.filter((service) => newEducationIds.has(service.id));
    const educationMetadata = new Map(initialServices.filter((service) => service.domain === "Education").map((service) => [service.id, service]));
    setAllServices((current) => {
      const currentIds = new Set(current.map((service) => service.id));
      const withMetadata = current.map((service) => {
        const seeded = educationMetadata.get(service.id);
        if (!seeded) return service;
        return {
          ...service,
          educationAudience: service.educationAudience ?? seeded.educationAudience,
          educationBoard: service.educationBoard ?? seeded.educationBoard,
          educationClass: service.educationClass ?? seeded.educationClass,
          educationYear: service.educationYear ?? seeded.educationYear,
          educationRegulation: service.educationRegulation ?? seeded.educationRegulation,
        };
      });
      return [...withMetadata, ...additions.filter((service) => !currentIds.has(service.id))];
    });
    setEducationCatalogMigrated(true);
  }, [educationCatalogMigrated, setAllServices, setEducationCatalogMigrated]);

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

  const navigate = useCallback((nextPage: AppPage) => {
    if (!authUser && nextPage !== "Sign in" && nextPage !== "OneSafe Emergency") {
      routerNavigate(pagePaths["Sign in"]);
      return;
    }
    routerNavigate(pagePaths[nextPage]);
    setMobileNav(false);
    setProfileMenu(false);
    if (nextPage !== "Search results") {
      setSubmittedQuery("");
      setQuery("");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [authUser, routerNavigate]);

  const completeAuthentication = useCallback((user: User) => {
    setProfile((current) => ({
      ...current,
      name: user.displayName || current.name,
      email: user.email || current.email,
    }));
    routerNavigate(pagePaths.Overview);
    setMobileNav(false);
    setProfileMenu(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [routerNavigate, setProfile]);

  const handleSignOut = async () => {
    try {
      assistantRequestId.current += 1;
      setAssistantLoading(false);
      setAssistantPrompt("");
      setAssistantSubmittedPrompt("");
      setAssistantAnswer("");
      setAssistantAsked(false);
      setAssistantError("");
      setAssistantErrorDetails(null);
      await firebaseAuthSignOut();
      setDemoRole("member");
      routerNavigate(pagePaths["Sign in"]);
      notify("You have signed out.");
    } catch (error) {
      notify(error instanceof Error ? `Sign out failed: ${error.message}` : "Sign out failed. Try again.");
    }
  };

  const serviceCatalog = useMemo<ManagedService[]>(() => {
    const knownIds = new Set(allServices.map((service) => service.id));
    const officialResources = initialServices.filter((service) => service.officialUrl && !knownIds.has(service.id));
    return [...allServices, ...officialResources];
  }, [allServices]);
  const visibleServices = useMemo(
    () => serviceCatalog.filter((service) => service.approvalStatus !== "Pending review"),
    [serviceCatalog],
  );

  const searchResults = useMemo(() => {
    const text = submittedQuery.toLocaleLowerCase().trim();
    const tokens = searchTokens(text);
    const priceSensitive = /\b(affordable|budget|cheap|cheapest|inexpensive|low[-\s]?cost|lowest)\b/.test(text);
    const parsedMax = Number(maxPrice);
    const results = visibleServices.filter((service) => {
      const searchableText = [
        service.name,
        service.domain,
        service.category,
        service.provider,
        service.description,
        service.eligibility,
        service.availability,
        service.location,
        service.priceLabel,
        service.source,
      ]
        .join(" ")
        .toLocaleLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .replace(/\s+/g, " ");
      const matchesText =
        tokens.length === 0
        || tokens.every((token) => (searchAliases[token] ?? [token]).some((term) => ` ${searchableText} `.includes(` ${term} `)));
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
  const emi =
    principal > 0 && months > 0
      ? monthlyRate === 0
        ? principal / months
        : (principal * monthlyRate * (1 + monthlyRate) ** months) / ((1 + monthlyRate) ** months - 1)
      : 0;
  const totalPayment = emi * months;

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
    setAssistantErrorDetails(null);
    setSearchSubmission((current) => current + 1);
    routerNavigate(pagePaths["Search results"]);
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
    routerNavigate(pagePaths["Search results"]);
    setMobileNav(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleSaved = (id: string) => {
    const exists = saved.includes(id);
    setSaved((current) => (exists ? current.filter((item) => item !== id) : [...current, id]));
    notify(exists ? "Removed from saved services" : "Saved for later");
  };

  const submitApplication = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!dialog) return;
    const application: Application = {
      id: `APP-${Math.floor(24000 + Math.random() * 7000)}`,
      service: dialog.service.name,
      domain: dialog.service.domain,
      date: formatShortDate(),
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
    const record: ManagedService = {
      id: `custom-${Date.now()}`,
      name: cleanName,
      domain: newServiceDomain,
      category: newServiceCategory,
      provider: activeRole === "admin" ? "OneHub admin" : `${profile.name} · provider`,
      description: newServiceDescription.trim(),
      eligibility: "Confirm details with the provider",
      availability: "Provider confirmation required",
      price: Math.max(0, Number(newServicePrice) || 0),
      priceLabel: Number(newServicePrice) > 0 ? `${currency.format(Number(newServicePrice))} · provider supplied` : "Contact provider",
      location: profile.location || "Location not provided",
      source: reviewRequired ? "Provider submission · pending verification" : "Admin-created listing",
      updated: formatShortDate(),
      icon: "book",
      approvalStatus: reviewRequired ? "Pending review" : "Approved",
    };
    setAllServices((current) => [record, ...current]);
    setNewServiceName("");
    setNewServiceDescription("");
    notify(reviewRequired ? "Submitted for admin review; it is not publicly visible." : "Service created.");
  };

  const approveService = (id: string) => {
    setAllServices((current) =>
      current.map((service) =>
        service.id === id
          ? { ...service, approvalStatus: "Approved", source: "Provider supplied · verify before relying" }
          : service,
      ),
    );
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
      const documentItem: DocumentItem = {
        id: `doc-${Date.now()}`,
        name: file.name,
        category: file.type || "File",
        size: file.size,
        dataUrl: reader.result,
        added: formatShortDate(),
      };
      setDocuments((current) => [documentItem, ...current]);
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

  const askAssistant = useCallback(async (message: string) => {
    const requestId = ++assistantRequestId.current;
    const cleanMessage = message.trim();
    const selectedDomain = domainFilter === "All domains" ? "All" : domainFilter;
    setAssistantPrompt(cleanMessage);
    setAssistantSubmittedPrompt(cleanMessage);
    setAssistantAsked(true);
    setAssistantError("");
    setAssistantErrorDetails(null);
    setAssistantAnswer("");
    setAssistantServiceIds([]);
    setAssistantMode("local");

    if (!cleanMessage) {
      setAssistantError("Enter a question to get started.");
      return;
    }
    if (cleanMessage.length > 1500) {
      setAssistantError("Keep your question under 1,500 characters.");
      return;
    }

    setAssistantLoading(true);
    try {
      if (!workerBaseUrl) {
        setAssistantMode("local");
        setAssistantAnswer("The Gemini Worker is not configured. Showing locally matched sample listings only.");
        return;
      }

      const idToken = await firebaseAuth?.currentUser?.getIdToken();
      if (!idToken) throw new Error("Your Firebase session expired. Sign in again before using Gemini.");

      const result = await sendAiChatRequest({
        idToken,
        question: cleanMessage,
        domain: selectedDomain,
        language: assistantLanguage,
      });

      if (requestId !== assistantRequestId.current) return;
      setAssistantAnswer(result.answer.trim());
      setAssistantMode(result.isMock || result.provider === "mock" ? "mock" : "gemini");
    } catch (error) {
      if (requestId !== assistantRequestId.current) return;
      setAssistantMode("gemini");
      if (error instanceof Error) {
        const diag = error as ApiDiagnosticError;
        setAssistantError(diag.message);
        setAssistantErrorDetails({
          status: diag.status,
          code: diag.code,
          geminiStatus: diag.geminiStatus,
          upstreamStatus: diag.upstreamStatus,
          upstreamMessage: diag.upstreamMessage,
          model: diag.model,
          apiVersion: diag.apiVersion,
          hint: diag.hint,
        });
      } else {
        setAssistantError("The assistant request failed. Try again.");
      }
    } finally {
      if (requestId === assistantRequestId.current) setAssistantLoading(false);
    }
  }, [assistantLanguage, domainFilter]);

  useEffect(() => {
    if (currentPage !== "Search results" || searchSubmission === handledSearchSubmission.current) return;
    handledSearchSubmission.current = searchSubmission;
    if (submittedQuery && searchResults.length === 0) {
      void askAssistant(submittedQuery);
    }
  }, [askAssistant, currentPage, searchResults.length, searchSubmission, submittedQuery]);

  const exportUserData = () => {
    downloadJson(`onehub-export-${new Date().toISOString().slice(0, 10)}.json`, {
      exportedAt: new Date().toISOString(),
      profile,
      savedServiceIds: saved,
      applications,
      bookings,
      budget,
      documentsMetadata: documents.map(({ dataUrl: _dataUrl, ...rest }) => rest),
      note: "Binary document data URLs are excluded from JSON export for file size safety.",
    });
    notify("Exported your OneHub local data as JSON.");
  };

  // Public OneSafe route — ALWAYS accessible without authentication or AI!
  if (!authUser && location.pathname === pagePaths["OneSafe Emergency"]) {
    return (
      <div className="auth-standalone" data-theme={theme}>
        <EmergencyPage isAuthenticated={false} onBack={() => routerNavigate(pagePaths["Sign in"])} />
      </div>
    );
  }

  // Unauthenticated gate for workspace routes.
  if (!authUser) {
    return (
      <div className="auth-standalone" data-theme={theme}>
        <AuthPage
          auth={firebaseAuth}
          user={null}
          role="member"
          ready={authReady}
          statusError={authStatusError}
          onAuthenticated={completeAuthentication}
          onGoogleSignIn={signInWithGoogle}
          onPasswordReset={sendPasswordReset}
          onOpenEmergency={() => routerNavigate(pagePaths["OneSafe Emergency"])}
        />
      </div>
    );
  }

  const serviceFormValues = {
    newServiceName,
    setNewServiceName,
    newServiceDomain,
    setNewServiceDomain,
    newServiceDescription,
    setNewServiceDescription,
    newServicePrice,
    setNewServicePrice,
    newServiceCategory,
    setNewServiceCategory,
  };

  return (
    <>
      <AppLayout
        page={currentPage}
        profile={profile}
        activeRole={activeRole}
        authUserEmail={authUser.email}
        isAuthenticated={Boolean(authUser)}
        theme={theme}
        onToggleTheme={toggleTheme}
        mobileNav={mobileNav}
        setMobileNav={setMobileNav}
        profileMenu={profileMenu}
        setProfileMenu={setProfileMenu}
        query={query}
        setQuery={setQuery}
        onSearchSubmit={runSearch}
        onNavigate={navigate}
        onSignOut={() => void handleSignOut()}
        onNotify={notify}
        storageError={storageError}
        authStatusError={authStatusError}
        toast={toast}
        uploadRef={uploadRef}
        onFileUpload={handleUpload}
      >
        <Routes>
          <Route
            path="/"
            element={
              <OverviewPage
                profile={profile}
                services={visibleServices}
                savedCount={saved.length}
                applications={applications}
                bookings={bookings}
                onNavigate={navigate}
                onExplore={submitSearch}
                onService={(service) => setDialog({ service, type: "details" })}
                saved={saved}
                onToggleSaved={toggleSaved}
              />
            }
          />
          <Route path="/explore" element={<ExploreDomainsPage services={visibleServices} onNavigate={navigate} />} />
          {domainNames.map((domain) => (
            <Route
              key={domain}
              path={pagePaths[domain]}
              element={
                <DomainPage
                  domain={domain}
                  items={visibleServices.filter((service) => service.domain === domain)}
                  onService={(service) => setDialog({ service, type: "details" })}
                  onFeatureSearch={exploreFeature}
                  emi={{ emiPrincipal, emiRate, emiYears, setEmiPrincipal, setEmiRate, setEmiYears, emi, totalPayment }}
                  budget={budget}
                  setBudget={setBudget}
                  marketFilter={marketFilter}
                  setMarketFilter={setMarketFilter}
                  saved={saved}
                  onToggleSaved={toggleSaved}
                />
              }
            />
          ))}
          <Route
            path="/search"
            element={
              <SearchResultsPage
                results={searchResults}
                categories={[...new Set(visibleServices.map((service) => service.category))].sort()}
                query={submittedQuery}
                domainFilter={domainFilter}
                setDomainFilter={setDomainFilter}
                categoryFilter={categoryFilter}
                setCategoryFilter={setCategoryFilter}
                locationFilter={locationFilter}
                setLocationFilter={setLocationFilter}
                maxPrice={maxPrice}
                setMaxPrice={setMaxPrice}
                onService={(service) => setDialog({ service, type: "details" })}
                saved={saved}
                onToggleSaved={toggleSaved}
                assistantAsked={assistantAsked}
                assistantAnswer={assistantAnswer}
                assistantServiceIds={assistantServiceIds}
                assistantLoading={assistantLoading}
                assistantError={assistantError}
                assistantMode={assistantMode}
                items={visibleServices}
                onAssistantOpen={() => navigate("AI Assistant")}
              />
            }
          />
          <Route
            path="/saved"
            element={
              <CollectionPage
                title="Saved services"
                description="Your shortlist across every OneHub domain."
                items={visibleServices.filter((service) => saved.includes(service.id))}
                empty="Services you save will show up here."
                onService={(service) => setDialog({ service, type: "details" })}
                saved={saved}
                onToggleSaved={toggleSaved}
              />
            }
          />
          <Route
            path="/applications"
            element={
              <ApplicationsPage
                applications={applications}
                onRemove={(id) => {
                  setApplications((current) => current.filter((app) => app.id !== id));
                  notify("Draft removed.");
                }}
              />
            }
          />
          <Route
            path="/bookings"
            element={
              <BookingsPage
                bookings={bookings}
                onCancel={(id) => {
                  setBookings((current) =>
                    current.map((booking) => (booking.id === id ? { ...booking, status: "Cancellation requested" } : booking)),
                  );
                  notify("Cancellation request saved. Contact the provider directly to confirm.");
                }}
              />
            }
          />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route
            path="/documents"
            element={
              <DocumentsPage
                documents={documents}
                uploadRef={uploadRef}
                onDelete={(id) => {
                  setDocuments((current) => current.filter((document) => document.id !== id));
                  notify("Document deleted from this browser.");
                }}
              />
            }
          />
          <Route
            path="/assistant"
            element={
              <AssistantPage
                profileName={profile.name.split(" ")[0]}
                prompt={assistantPrompt}
                setPrompt={setAssistantPrompt}
                submittedPrompt={assistantSubmittedPrompt}
                language={assistantLanguage}
                setLanguage={setAssistantLanguage}
                asked={assistantAsked}
                answer={assistantAnswer}
                serviceIds={assistantServiceIds}
                loading={assistantLoading}
                error={assistantError}
                errorDetails={assistantErrorDetails}
                mode={assistantMode}
                geminiConfigured={Boolean(workerBaseUrl)}
                onAsk={askAssistant}
                items={visibleServices}
                onService={(service) => setDialog({ service, type: "details" })}
              />
            }
          />
          <Route
            path="/emergency"
            element={<EmergencyPage isAuthenticated onBack={() => navigate("Overview")} />}
          />
          <Route
            path="/settings"
            element={
              <SettingsPage
                profile={profile}
                role={activeRole}
                authenticated={Boolean(authUser)}
                emailVerified={authUser.emailVerified}
                authConfigured={authConfigured}
                setRole={(nextRole) => {
                  setDemoRole(nextRole);
                  notify(`Demo view switched to ${nextRole}. This is not a permission boundary.`);
                }}
                theme={theme}
                onThemeChange={setTheme}
                onSubmit={submitProfile}
                onNavigate={navigate}
                onExportData={exportUserData}
                onSendVerification={async () => {
                  try {
                    await sendVerificationEmail();
                    notify("Verification email sent. Check your inbox.");
                  } catch (error) {
                    notify(error instanceof Error ? error.message : "Could not send verification email.");
                  }
                }}
                onSendPasswordReset={async () => {
                  if (!authUser.email) return;
                  try {
                    await sendPasswordReset(authUser.email);
                    notify("Password reset link sent to your email.");
                  } catch (error) {
                    notify(error instanceof Error ? error.message : "Could not send password reset email.");
                  }
                }}
                onDeleteAccount={async () => {
                  try {
                    await deleteCurrentAccount();
                    notify("Your Firebase account has been deleted.");
                    routerNavigate(pagePaths["Sign in"]);
                  } catch (error) {
                    notify(error instanceof Error ? error.message : "Account deletion failed. Re-authenticate and try again.");
                  }
                }}
              />
            }
          />
          <Route
            path="/admin"
            element={
              authConfigured && activeRole !== "admin" ? (
                <EmptyState
                  title="Admin access required"
                  body="Admin roles require trusted server-side Firebase custom claims provisioning."
                  action={
                    <button className="button button-outline" onClick={() => navigate("Overview")}>
                      Return to OneHub
                    </button>
                  }
                />
              ) : (
                <AdminDashboardPage
                  services={allServices}
                  onApprove={approveService}
                  onDelete={(id) => {
                    setAllServices((current) => current.filter((service) => service.id !== id));
                    notify("Listing removed from the demo directory.");
                  }}
                  onServiceCreate={(event) => addService(event, false)}
                  values={serviceFormValues}
                />
              )
            }
          />
          <Route
            path="/provider"
            element={
              authConfigured && activeRole !== "provider" && activeRole !== "admin" ? (
                <EmptyState
                  title="Provider access required"
                  body="Provider roles require trusted server-side Firebase custom claims provisioning."
                  action={
                    <button className="button button-outline" onClick={() => navigate("Overview")}>
                      Return to OneHub
                    </button>
                  }
                />
              ) : (
                <ProviderDashboardPage
                  services={allServices.filter((service) => service.provider === `${profile.name} · provider`)}
                  onServiceCreate={(event) => addService(event, true)}
                  values={serviceFormValues}
                />
              )
            }
          />
          <Route path="/sign-in" element={<Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppLayout>

      {dialog && (
        <ServiceDialog
          dialog={dialog}
          onClose={() => setDialog(null)}
          onApply={submitApplication}
          onBook={submitBooking}
          onNotify={notify}
          onApplyStart={(service) => setDialog({ service, type: "apply" })}
          onBookStart={(service) => setDialog({ service, type: "book" })}
          saved={saved}
          onToggleSaved={toggleSaved}
        />
      )}
    </>
  );
}

export default App;
