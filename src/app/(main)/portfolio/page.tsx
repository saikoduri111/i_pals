import { PageTitle } from "@/components/common/PageTitle";
import { PortfolioList } from "@/components/portfolio/PortfolioList";
import { Briefcase } from "lucide-react";

export default function PortfolioPage() {
  return (
    <div className="space-y-8">
      <PageTitle 
        title="My Portfolio" 
        icon={Briefcase}
        description="Track your investments and their performance."
      />
      <PortfolioList />
    </div>
  );
}
