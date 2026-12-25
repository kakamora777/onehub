import { FileText, ShieldCheck } from "lucide-react";
import { PageHeading } from "../../components/PageHeading";

export function NotificationsPage() {
  const items = [
    {
      icon: FileText,
      title: "Application draft saved",
      body: "Your STEM scholarship draft is available in My Applications.",
      time: "12 Dec · 10:24 AM",
      color: "stat-blue",
    },
    {
      icon: ShieldCheck,
      title: "A quick reminder about sample data",
      body: "Confirm deadlines, provider details and prices with official sources before taking action.",
      time: "10 Dec · 9:00 AM",
      color: "stat-green",
    },
  ];

  return (
    <>
      <PageHeading eyebrow="STAY IN THE LOOP" title="Notifications" description="Updates and reminders related to your activity." />
      <div className="content-card notification-list">
        {items.map((item) => (
          <div className="notification-row" key={item.title}>
            <div className={`stat-icon ${item.color}`}>
              <item.icon size={18} />
            </div>
            <div>
              <strong>{item.title}</strong>
              <p>{item.body}</p>
              <span>{item.time}</span>
            </div>
            <span className="unread-dot" />
          </div>
        ))}
      </div>
    </>
  );
}
