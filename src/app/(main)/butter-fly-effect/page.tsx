
import { PageTitle } from "@/components/common/PageTitle";
import { ButterflyEffectTable } from "@/components/butterfly-effect/ButterflyEffectTable";
import { Wind } from "lucide-react";

export default function ButterFlyEffectPage() {
  return (
    <div className="space-y-8">
      <PageTitle 
        title="Butter Fly Effect" 
        icon={Wind}
        description="Daily market signals based on price action, volume, trend, and news sentiment analysis." 
      />
      <ButterflyEffectTable />
    </div>
  );
}
