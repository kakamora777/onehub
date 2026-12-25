import {
  Award,
  Bell,
  CalendarDays,
  FileText,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Leaf,
  MessageCircle,
  Search,
  Settings,
  ShieldAlert,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { AppPage, Domain } from "../types";

export const pagePaths: Record<AppPage, string> = {
  Overview: "/",
  "Explore Domains": "/explore",
  Education: "/domains/education",
  Finance: "/domains/finance",
  Healthcare: "/domains/healthcare",
  Agriculture: "/domains/agriculture",
  "My Applications": "/applications",
  "My Bookings": "/bookings",
  "My Transactions": "/transactions",
  "Saved Services": "/saved",
  Notifications: "/notifications",
  "My Documents": "/documents",
  "AI Assistant": "/assistant",
  "OneSafe Emergency": "/emergency",
  Settings: "/settings",
  "Admin dashboard": "/admin",
  "Provider dashboard": "/provider",
  "Search results": "/search",
  "Sign in": "/sign-in",
};

export const pathToPage: Record<string, AppPage> = Object.fromEntries(
  Object.entries(pagePaths).map(([label, path]) => [path, label as AppPage]),
);

export const pageIcons: Record<string, LucideIcon> = {
  Overview: Home,
  "Explore Domains": Search,
  Education: GraduationCap,
  Finance: Wallet,
  Healthcare: HeartPulse,
  Agriculture: Leaf,
  "My Applications": FileText,
  "My Bookings": CalendarDays,
  "My Transactions": Landmark,
  "Saved Services": Award,
  Notifications: Bell,
  "My Documents": FileText,
  "AI Assistant": MessageCircle,
  "OneSafe Emergency": ShieldAlert,
  Settings,
};

export const domainClass: Record<Domain, string> = {
  Education: "domain-blue",
  Finance: "domain-green",
  Healthcare: "domain-rose",
  Agriculture: "domain-lime",
};

export const navGroups: ReadonlyArray<ReadonlyArray<AppPage>> = [
  ["Overview", "Explore Domains"],
  ["Education", "Finance", "Healthcare", "Agriculture"],
  ["My Applications", "My Bookings", "My Transactions", "Saved Services"],
  ["OneSafe Emergency", "Notifications", "My Documents", "AI Assistant", "Settings"],
];

export const domainFeatures: Record<Domain, string[]> = {
  Education: ["Internships", "Hackathons", "Online certificates", "Scholarships", "PYQ papers", "Important questions", "Syllabus & regulations"],
  Finance: ["Budget planner", "Loan guides", "Insurance", "EMI calculator"],
  Healthcare: ["Doctors", "Clinics", "Labs", "Health resources", "Telemedicine"],
  Agriculture: ["Market prices", "Weather", "Crop resources", "Marketplace", "Government schemes"],
};

export const featureCategories: Record<Domain, string[]> = {
  Education: ["Internship", "Hackathons", "Online certificates", "Scholarship", "Previous-year papers (PYQ)", "Important questions", "Syllabus & regulations"],
  Finance: ["Money tools", "Loans", "Financial literacy", "Money tools"],
  Healthcare: ["Doctor", "Clinic", "Lab", "All categories", "Telemedicine"],
  Agriculture: ["All categories", "Weather", "Crop resources", "Marketplace", "Government schemes"],
};
