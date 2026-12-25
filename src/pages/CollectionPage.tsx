import { EmptyState } from "../components/EmptyState";
import { PageHeading } from "../components/PageHeading";
import { ServiceCard } from "../components/ServiceCard";
import type { Service } from "../types";

export function CollectionPage({
  title,
  description,
  items,
  empty,
  onService,
  saved,
  onToggleSaved,
}: {
  title: string;
  description: string;
  items: Service[];
  empty: string;
  onService: (service: Service) => void;
  saved: string[];
  onToggleSaved: (id: string) => void;
}) {
  return (
    <>
      <PageHeading eyebrow="YOUR ONEHUB" title={title} description={description} />
      {items.length ? (
        <div className="service-grid">
          {items.map((item) => (
            <ServiceCard key={item.id} service={item} onOpen={onService} saved={saved.includes(item.id)} onToggleSaved={onToggleSaved} />
          ))}
        </div>
      ) : (
        <EmptyState title="Nothing saved yet" body={empty} />
      )}
    </>
  );
}
