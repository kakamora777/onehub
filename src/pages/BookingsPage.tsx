import { CalendarDays } from "lucide-react";
import { EmptyState } from "../components/EmptyState";
import { PageHeading } from "../components/PageHeading";
import { StatusBadge } from "../components/StatusBadge";
import type { Booking } from "../types";

export function BookingsPage({
  bookings,
  onCancel,
}: {
  bookings: Booking[];
  onCancel: (id: string) => void;
}) {
  return (
    <>
      <PageHeading
        eyebrow="YOUR ONEHUB"
        title="My bookings"
        description="Appointment requests you have recorded. A request is not a confirmed appointment until the provider confirms directly."
      />
      <div className="content-card">
        {bookings.length === 0 ? (
          <EmptyState
            title="No appointment requests"
            body="Explore healthcare providers and request a sample time to see the tracking flow."
          />
        ) : (
          bookings.map((booking) => (
            <div className="booking-row" key={booking.id}>
              <div className="booking-calendar">
                <CalendarDays size={20} />
                <strong>{booking.date.split(" ")[0]}</strong>
                <span>{booking.date.split(" ").slice(1).join(" ")}</span>
              </div>
              <div className="booking-info">
                <strong>{booking.provider}</strong>
                <span>{booking.id} · {booking.time}</span>
                <StatusBadge status={booking.status} />
              </div>
              <button
                className="button button-outline button-small"
                disabled={booking.status === "Cancellation requested"}
                onClick={() => onCancel(booking.id)}
              >
                Request cancellation
              </button>
            </div>
          ))
        )}
        <div className="workflow-note">
          <CalendarDays size={17} />
          <span>Demo availability only. Contact the provider directly to confirm, change or cancel any real appointment.</span>
        </div>
      </div>
    </>
  );
}
