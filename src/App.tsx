import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import {
  Activity, ArrowRight, ArrowUpRight, Award, Bell, BookOpen, Bookmark, BookmarkCheck, BriefcaseBusiness,
  CalendarDays, Check, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, ClipboardCheck,
  CloudSun, FileText, Filter, GraduationCap, HeartPulse, Home, Landmark, Leaf, LogOut,
  Menu, MessageCircle, Moon, Search, Settings, ShieldCheck, SlidersHorizontal, Sprout, Stethoscope,
  Store, Sun, Wallet, X, type LucideIcon,
} from "lucide-react";
import {
  createUserWithEmailAndPassword, getRedirectResult, GoogleAuthProvider, onAuthStateChanged,
  signInWithEmailAndPassword, signInWithRedirect, signOut as firebaseSignOut, updateProfile,
  type Auth, type User,
} from "firebase/auth";
import { domainInfo, domainNames, marketPrices, services as initialServices, type Domain, type Service } from "./data";
import { firebaseAuth, isFirebaseConfigured } from "./firebase";

type AppPage =
  | "Overview" | "Explore Domains" | Domain | "My Applications" | "My Bookings"
  | "My Transactions" | "Saved Services" | "Notifications" | "My Documents"
  | "AI Assistant" | "Settings" | "Admin dashboard" | "Provider dashboard" | "Search results" | "Sign in";
type Role = "member" | "provider" | "admin";
type Application = { id: string; service: string; domain: Domain; date: string; status: string };
type Booking = { id: string; provider: string; date: string; time: string; status: string };
type BudgetPlan = { income: string; categories: { housing: string; food: string; transport: string; education: string; other: string } };
type DocumentItem = { id: string; name: string; category: string; size: number; dataUrl: string; added: string };
type Profile = { name: string; email: string; phone: string; location: string; education: string; interests: string; language: string };
type AssistantMode = "local" | "gemini";
type Theme = "light" | "dark";
const geminiWorkerUrl = import.meta.env.VITE_GEMINI_WORKER_URL?.trim().replace(/\/+$/, "") ?? "";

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
