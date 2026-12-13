import { REPORTS } from "@/lib/reports";

export function generateStaticParams() {
  return REPORTS.map((period) => ({ period: period.id }));
}

export const dynamicParams = false;

export default function ReportLayout({ children }: { children: React.ReactNode }) {
  return children;
}
