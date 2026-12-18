import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Building2,
  ClipboardList,
  Code,
  Database,
  FileCheck2,
  Gavel,
  GraduationCap,
  Layers,
  ListChecks,
  MessageSquareText,
  Radio,
  Scale,
  ScanSearch,
  Server,
  ShieldCheck,
  Terminal,
  Trophy,
  UserRound,
} from "lucide-react";
import type { IconName } from "./content";

const icons: Record<IconName, LucideIcon> = {
  gavel: Gavel,
  listChecks: ListChecks,
  shieldCheck: ShieldCheck,
  code: Code,
  terminal: Terminal,
  database: Database,
  layers: Layers,
  radio: Radio,
  scale: Scale,
  activity: Activity,
  trophy: Trophy,
  user: UserRound,
  clipboard: ClipboardList,
  graduation: GraduationCap,
  building: Building2,
  server: Server,
  fileCheck: FileCheck2,
  message: MessageSquareText,
  scan: ScanSearch,
};

export function MarketingIcon({
  name,
  className,
}: {
  name: IconName;
  className?: string;
}) {
  const Icon = icons[name];
  return <Icon className={className} aria-hidden="true" />;
}
