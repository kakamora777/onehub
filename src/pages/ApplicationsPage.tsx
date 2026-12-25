import { FileText } from "lucide-react";
import { EmptyState } from "../components/EmptyState";
import { PageHeading } from "../components/PageHeading";
import { StatusBadge } from "../components/StatusBadge";
import { domainClass } from "../config/navigation";
import type { Application } from "../types";

export function ApplicationsPage({
  applications,
  onRemove,
}: {
  applications: Application[];
  onRemove: (id: string) => void;
}) {
  return (
    <>
      <PageHeading
        eyebrow="YOUR ONEHUB"
        title="My applications"
        description="Track application drafts and any progress you record here. OneHub has not submitted these to external providers."
      />
      <div className="content-card">
        {applications.length === 0 ? (
          <EmptyState
            title="No applications started"
            body="Browse education opportunities and save an application draft to track it here."
          />
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Application</th>
                  <th>Domain</th>
                  <th>Created</th>
                  <th>Progress</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.id}>
                    <td><strong>{app.service}</strong><small>{app.id} · OneHub draft</small></td>
                    <td><span className={`service-domain ${domainClass[app.domain]}`}>{app.domain}</span></td>
                    <td>{app.date}</td>
                    <td><StatusBadge status={app.status} /></td>
                    <td><button className="table-action" onClick={() => onRemove(app.id)}>Remove draft</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="workflow-note">
          <FileText size={17} />
          <span>
            <strong>External applications:</strong> A draft here is not an official submission. Follow the provider’s official instructions and submit directly when required.
          </span>
        </div>
      </div>
    </>
  );
}
