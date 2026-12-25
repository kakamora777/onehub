import { ArrowRight, RefreshCw, Store } from "lucide-react";
import { useState, type FormEvent } from "react";
import { EmptyState } from "../components/EmptyState";
import { Icon } from "../components/Icon";
import { PageHeading } from "../components/PageHeading";
import { StatusBadge } from "../components/StatusBadge";
import { domainClass } from "../config/navigation";
import { domainNames } from "../data/catalog";
import { firebaseAuth } from "../firebase";
import {
  fetchAvailableGeminiModels,
  fetchWorkerHealth,
  workerBaseUrl,
  type GeminiModelsResponse,
  type WorkerHealthResponse,
} from "../services/apiClient";
import type { Domain, ManagedService, ServiceFormValues } from "../types";

export function ServiceForm({
  values,
  onSubmit,
  buttonText,
}: {
  values: ServiceFormValues;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  buttonText: string;
}) {
  return (
    <form className="service-create-form" onSubmit={onSubmit}>
      <div className="form-grid">
        <label>
          Service name
          <input
            value={values.newServiceName}
            onChange={(event) => values.setNewServiceName(event.target.value)}
            placeholder="e.g. Community coding workshop"
            required
          />
        </label>
        <label>
          Domain
          <select
            value={values.newServiceDomain}
            onChange={(event) => values.setNewServiceDomain(event.target.value as Domain)}
          >
            {domainNames.map((domain) => <option key={domain}>{domain}</option>)}
          </select>
        </label>
        <label>
          Category
          <input
            value={values.newServiceCategory}
            onChange={(event) => values.setNewServiceCategory(event.target.value)}
            required
          />
        </label>
        <label>
          Listed price (₹)
          <input
            type="number"
            min="0"
            value={values.newServicePrice}
            onChange={(event) => values.setNewServicePrice(event.target.value)}
          />
        </label>
        <label className="form-full">
          Description
          <textarea
            value={values.newServiceDescription}
            onChange={(event) => values.setNewServiceDescription(event.target.value)}
            rows={3}
            placeholder="Describe the service and who it may be for."
            required
          />
        </label>
      </div>
      <button className="button button-primary" type="submit">
        {buttonText} <ArrowRight size={15} />
      </button>
    </form>
  );
}

export function AdminDashboardPage({
  services,
  onApprove,
  onDelete,
  onServiceCreate,
  values,
}: {
  services: ManagedService[];
  onApprove: (id: string) => void;
  onDelete: (id: string) => void;
  onServiceCreate: (event: FormEvent<HTMLFormElement>) => void;
  values: ServiceFormValues;
}) {
  const pending = services.filter((service) => service.approvalStatus === "Pending review");
  const [diagLoading, setDiagLoading] = useState(false);
  const [diagError, setDiagError] = useState("");
  const [health, setHealth] = useState<WorkerHealthResponse | null>(null);
  const [modelsInfo, setModelsInfo] = useState<GeminiModelsResponse | null>(null);

  const runDiagnostics = async () => {
    setDiagLoading(true);
    setDiagError("");
    try {
      const healthData = await fetchWorkerHealth();
      setHealth(healthData);
      const token = await firebaseAuth?.currentUser?.getIdToken();
      if (token) {
        const modelsData = await fetchAvailableGeminiModels(token);
        setModelsInfo(modelsData);
      }
    } catch (error) {
      setDiagError(error instanceof Error ? error.message : "Could not run Worker diagnostics.");
    } finally {
      setDiagLoading(false);
    }
  };

  return (
    <>
      <PageHeading
        eyebrow="ADMIN WORKSPACE"
        title="Admin dashboard"
        description="Backend-enforced API diagnostics and demo directory moderation. Local listing edits do not affect a production database."
      />

      <div className="admin-stats">
        <div><span>Directory listings</span><strong>{services.length}</strong><small>Sample + local records</small></div>
        <div><span>Pending review</span><strong>{pending.length}</strong><small>Provider submissions</small></div>
        <div><span>Worker URL</span><strong>{workerBaseUrl ? "Set" : "Off"}</strong><small>{workerBaseUrl ? "Configured" : "Local sample mode"}</small></div>
        <div><span>Payments</span><strong>0</strong><small>No payments processed</small></div>
      </div>

      <section className="content-card diag-card">
        <div className="section-heading">
          <div>
            <div className="eyebrow">API HEALTH & GEMINI DIAGNOSTICS</div>
            <h3>Verify Worker & available models</h3>
          </div>
          <button
            className="button button-outline button-small"
            type="button"
            disabled={!workerBaseUrl || diagLoading}
            onClick={() => void runDiagnostics()}
          >
            <RefreshCw size={14} /> {diagLoading ? "Checking…" : "Run diagnostic check"}
          </button>
        </div>
        {!workerBaseUrl && <p className="form-help">Set <code>VITE_GEMINI_WORKER_URL</code> to enable live Worker diagnostics.</p>}
        {diagError && <div className="auth-alert auth-error" role="alert">{diagError}</div>}
        {health && (
          <div className="detail-grid">
            <div><span>Worker status</span><strong>{health.status} (v{health.version})</strong></div>
            <div><span>AION provider</span><strong>{health.aiProvider || "gemini"}</strong></div>
            <div><span>Auth configured</span><strong>{health.authConfigured ? "Yes" : "No"}</strong></div>
            <div><span>AI ready</span><strong>{health.aiConfigured ? "Yes" : "No"}</strong></div>
            <div><span>Checked at</span><strong>{new Date(health.timestamp).toLocaleTimeString()}</strong></div>
          </div>
        )}
        {modelsInfo && (
          <div className="assistant-diagnostic-box">
            <span><strong>Configured model:</strong> {modelsInfo.configuredModel} ({modelsInfo.apiVersion})</span>
            <span><strong>Listed in models.list:</strong> {modelsInfo.configuredModelListed ? "Yes" : "No"}</span>
            <span><strong>Models advertising generateContent:</strong> {modelsInfo.models.map((m) => m.id).join(", ") || "None"}</span>
            <span><strong>Note:</strong> {modelsInfo.note}</span>
          </div>
        )}
      </section>

      <div className="admin-grid">
        <section className="content-card">
          <div className="section-heading">
            <div><div className="eyebrow">REVIEW QUEUE</div><h3>Provider submissions</h3></div>
            <span className="sample-chip">{pending.length} pending</span>
          </div>
          {pending.length === 0 ? (
            <EmptyState title="Review queue is clear" body="Provider-submitted listings will appear here for moderation." />
          ) : (
            pending.map((service) => (
              <div className="moderation-row" key={service.id}>
                <div>
                  <strong>{service.name}</strong>
                  <span>{service.domain} · {service.provider}</span>
                  <p>{service.description}</p>
                </div>
                <div>
                  <button className="button button-primary button-small" onClick={() => onApprove(service.id)}>Approve</button>
                  <button className="table-action" onClick={() => onDelete(service.id)}>Reject</button>
                </div>
              </div>
            ))
          )}
        </section>

        <section className="content-card">
          <div className="eyebrow">DIRECTORY MANAGEMENT</div>
          <h3>Create a listing</h3>
          <p className="form-help">Admin-created entries are visible in this demo directory. Verify sources before publishing in a live product.</p>
          <ServiceForm values={values} onSubmit={onServiceCreate} buttonText="Create listing" />
        </section>
      </div>

      <section className="content-card directory-table">
        <div className="section-heading">
          <div><div className="eyebrow">CATALOG</div><h3>Service listings</h3></div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr><th>Name</th><th>Domain</th><th>Provider</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {services.slice(0, 8).map((service) => (
                <tr key={service.id}>
                  <td><strong>{service.name}</strong></td>
                  <td>{service.domain}</td>
                  <td>{service.provider}</td>
                  <td><StatusBadge status={service.approvalStatus || "Sample listing"} /></td>
                  <td><button className="table-action" onClick={() => onDelete(service.id)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export function ProviderDashboardPage({
  services,
  onServiceCreate,
  values,
}: {
  services: ManagedService[];
  onServiceCreate: (event: FormEvent<HTMLFormElement>) => void;
  values: ServiceFormValues;
}) {
  return (
    <>
      <PageHeading
        eyebrow="PROVIDER WORKSPACE · DEMO"
        title="Your provider workspace"
        description="Submit a service listing for admin review. This preview does not accept real bookings or payments."
      />
      <div className="provider-banner">
        <Store size={20} />
        <div>
          <strong>Listings are reviewed before public visibility</strong>
          <span>Approved providers, availability and transactions are not connected in this demo.</span>
        </div>
        <span className="sample-chip">Provider preview</span>
      </div>
      <div className="admin-grid">
        <section className="content-card">
          <div className="eyebrow">YOUR LISTINGS</div>
          <h3>Service submissions</h3>
          {services.length === 0 ? (
            <EmptyState title="No listings submitted" body="Create a listing to see the moderation status." />
          ) : (
            services.map((service) => (
              <div className="provider-listing" key={service.id}>
                <div className={`mini-row-icon ${domainClass[service.domain]}`}>
                  <Icon name={service.icon} size={17} />
                </div>
                <div>
                  <strong>{service.name}</strong>
                  <span>{service.domain} · {service.category}</span>
                </div>
                <StatusBadge status={service.approvalStatus || "Pending review"} />
              </div>
            ))
          )}
        </section>
        <section className="content-card">
          <div className="eyebrow">ADD A SERVICE</div>
          <h3>Submit for review</h3>
          <p className="form-help">Only admin-approved submissions appear in the public directory.</p>
          <ServiceForm values={values} onSubmit={onServiceCreate} buttonText="Submit for review" />
        </section>
      </div>
    </>
  );
}
