import { FileText, ShieldCheck, X } from "lucide-react";
import type { RefObject } from "react";
import { EmptyState } from "../components/EmptyState";
import { PageHeading } from "../components/PageHeading";
import type { DocumentItem } from "../types";
import { formatBytes } from "../utils/format";

export function DocumentsPage({
  documents,
  uploadRef,
  onDelete,
}: {
  documents: DocumentItem[];
  uploadRef: RefObject<HTMLInputElement>;
  onDelete: (id: string) => void;
}) {
  return (
    <>
      <PageHeading
        eyebrow="PRIVATE TO THIS BROWSER"
        title="My documents"
        description="A private document space for your demo. Files stay in this browser’s local storage; they are not securely uploaded or synced."
        action={
          <button className="button button-primary" onClick={() => uploadRef.current?.click()}>
            <FileText size={16} /> Upload a document
          </button>
        }
      />
      <div className="privacy-banner">
        <ShieldCheck size={19} />
        <div>
          <strong>Browser-only demo storage</strong>
          <p>Do not store sensitive identity, medical, or financial documents here. This prototype does not provide encrypted cloud storage, access controls or backups.</p>
        </div>
      </div>
      <div className="content-card">
        {documents.length === 0 ? (
          <EmptyState
            title="Your vault is empty"
            body="Add a small non-sensitive sample file to try the local document flow."
            action={
              <button className="button button-outline" onClick={() => uploadRef.current?.click()}>
                Choose a file
              </button>
            }
          />
        ) : (
          <div className="document-list">
            {documents.map((document) => (
              <div className="document-row" key={document.id}>
                <div className="document-icon"><FileText size={20} /></div>
                <div className="document-copy">
                  <strong>{document.name}</strong>
                  <span>{document.category || "File"} · {formatBytes(document.size)} · Added {document.added}</span>
                </div>
                <a className="table-action" href={document.dataUrl} target="_blank" rel="noreferrer">Preview</a>
                <button
                  className="icon-button delete-icon"
                  aria-label={`Delete ${document.name}`}
                  onClick={() => onDelete(document.id)}
                >
                  <X size={17} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
