import {
  Activity,
  Award,
  BookOpen,
  BriefcaseBusiness,
  CircleHelp,
  ClipboardCheck,
  CloudSun,
  HeartPulse,
  Landmark,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
  Stethoscope,
  Store,
  type LucideIcon,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  award: Award,
  book: BookOpen,
  briefcase: BriefcaseBusiness,
  clipboard: ClipboardCheck,
  calculator: SlidersHorizontal,
  landmark: Landmark,
  shield: ShieldCheck,
  heart: HeartPulse,
  activity: Activity,
  user: Stethoscope,
  cloud: CloudSun,
  sprout: Sprout,
  store: Store,
};

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const Component = iconMap[name] ?? CircleHelp;
  return <Component size={size} strokeWidth={1.8} aria-hidden="true" />;
}

export function MapPinIcon() {
  return <span className="pin-mark" aria-hidden="true">⌖</span>;
}
