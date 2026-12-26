import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Live } from "@/components/live";
import { ReportScreen } from "@/components/screens/report-screen";
import { BAKED_QUERY } from "@/lib/baked";
import { getDataset } from "@/lib/mock/generate";
import { findReport } from "@/lib/reports";
import { pageMeta } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ period: string }> }): Promise<Metadata> {
  const { period } = await params;
  return pageMeta(`/reports/${period}`, findReport(period)?.label);
}

export default async function ReportPeriodPage({ params }: { params: Promise<{ period: string }> }) {
  const { period: periodId } = await params;
  if (!findReport(periodId)) notFound();
  return (
    <Live screen="report">
      <ReportScreen periodId={periodId} ds={getDataset()} q={BAKED_QUERY} />
    </Live>
  );
}
