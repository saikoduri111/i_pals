
import { PageTitle } from "@/components/common/PageTitle";
import { CompetitionList } from "@/components/competitions/CompetitionList";
import { CreateCompetitionDialog } from "@/components/competitions/CreateCompetitionDialog";
import { Trophy } from "lucide-react";

export default function CompetitionsPage() {
  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <PageTitle 
          title="Trading Competitions" 
          icon={Trophy}
          description="Test your skills, climb the leaderboards, and win exciting prizes." 
          className="mb-0"
        />
        <CreateCompetitionDialog />
      </div>
      <CompetitionList />
    </div>
  );
}
