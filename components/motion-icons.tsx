import {
  BatteryCharging,
  ChartLine,
  CircleCheck,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  ListChecks,
  ScrollText,
  TrendingDown,
  TriangleExclamationPoint,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Short icon motions for the sidebar and for status.
 *
 * Adapted from AnimateIcons (MIT): https://github.com/Avijit07x/animateicons
 * Copyright (c) 2025 Avijit Dey. Only the motions this console uses are adapted,
 * and they are shorter than the originals so they sit in the 120–220ms range.
 * Nothing here loops. The needs-attention mark nudges once when it appears.
 *
 * Shapes are the Lucide icons already used in this console (ISC,
 * Copyright Lucide Icons and Contributors).
 */

export type MotionName =
  | "portfolio"
  | "assets"
  | "markets"
  | "decisions"
  | "reports"
  | "audit"
  | "on-plan"
  | "below-plan"
  | "needs-approval"
  | "maintenance"
  | "needs-attention";

export type GlyphProps = {
  size?: number;
  className?: string;
  "aria-hidden"?: boolean | "true";
};

const ICONS: Record<MotionName, LucideIcon> = {
  portfolio: LayoutDashboard,
  assets: BatteryCharging,
  markets: ChartLine,
  decisions: ListChecks,
  reports: FileText,
  audit: ScrollText,
  "on-plan": CircleCheck,
  "below-plan": TrendingDown,
  "needs-approval": ClipboardCheck,
  maintenance: Wrench,
  "needs-attention": TriangleExclamationPoint,
};

/** Fixed box. Transforms paint inside it, so a motion does not move the layout. */
export function MotionIcon({ name, size = 16, className }: { name: MotionName; size?: number; className?: string }) {
  const Icon = ICONS[name];
  return (
    <span
      data-icon={name}
      className={cn("motion-icon-box", `mi-${name}`, className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span className="motion-icon-move">
        <Icon size={size} className="motion-glyph" />
      </span>
    </span>
  );
}

function glyph(name: MotionName) {
  function Icon({ size = 16, className }: GlyphProps) {
    return <MotionIcon name={name} size={size} className={className} />;
  }
  Icon.displayName = name;
  return Icon;
}

export const PortfolioIcon = glyph("portfolio");
export const AssetsIcon = glyph("assets");
export const MarketsIcon = glyph("markets");
export const DecisionsIcon = glyph("decisions");
export const ReportsIcon = glyph("reports");
export const AuditIcon = glyph("audit");

export function markForPlan(state: string): "on-plan" | "below-plan" | undefined {
  if (state === "on_plan") return "on-plan";
  if (state === "below_market" || state === "below_availability") return "below-plan";
  return undefined;
}

export function markForAttention(text: string): "needs-attention" | undefined {
  if (
    text === "Needs a decision" ||
    text === "Availability is the reason" ||
    text === "Availability" ||
    text === "Prequalification blocked"
  ) {
    return "needs-attention";
  }
  return undefined;
}
