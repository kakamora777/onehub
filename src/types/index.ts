import type { Domain, Service } from "../data/catalog";

export type { Domain, Service };

export type AppPage =
  | "Overview"
  | "Explore Domains"
  | Domain
  | "My Applications"
  | "My Bookings"
  | "My Transactions"
  | "Saved Services"
  | "Notifications"
  | "My Documents"
  | "AI Assistant"
  | "OneSafe Emergency"
  | "Settings"
  | "Admin dashboard"
  | "Provider dashboard"
  | "Search results"
  | "Sign in";

export type Role = "member" | "provider" | "professional" | "admin";

export type ManagedService = Service & { approvalStatus?: string };

export interface Application {
  id: string;
  service: string;
  domain: Domain;
  date: string;
  status: string;
}

export interface Booking {
  id: string;
  provider: string;
  date: string;
  time: string;
  status: string;
}

export interface BudgetPlan {
  income: string;
  categories: {
    housing: string;
    food: string;
    transport: string;
    education: string;
    other: string;
  };
}

export interface DocumentItem {
  id: string;
  name: string;
  category: string;
  size: number;
  dataUrl: string;
  added: string;
}

export interface Profile {
  name: string;
  email: string;
  phone: string;
  location: string;
  education: string;
  interests: string;
  language: string;
}

export type AssistantMode = "local" | "mock" | "gemini";
export type AssistantLanguage = "English" | "Hindi" | "Telugu";
export type Theme = "light" | "dark";

export interface ServiceFormValues {
  newServiceName: string;
  setNewServiceName: (value: string) => void;
  newServiceDomain: Domain;
  setNewServiceDomain: (value: Domain) => void;
  newServiceDescription: string;
  setNewServiceDescription: (value: string) => void;
  newServicePrice: string;
  setNewServicePrice: (value: string) => void;
  newServiceCategory: string;
  setNewServiceCategory: (value: string) => void;
}
