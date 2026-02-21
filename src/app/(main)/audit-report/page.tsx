
import { PageTitle } from "@/components/common/PageTitle";
import { AuditReportSection } from "@/components/audit-report/AuditReportSection";
import { History } from "lucide-react";

export default function AuditReportPage() {
  return (
    <div className="space-y-8">
      <PageTitle 
        title="Historical Analysis Audit Report" 
        icon={History}
        description="Review past 'Hot Stocks' analysis, their performance, and download detailed reports." 
      />
      <AuditReportSection />
    </div>
  );
}
