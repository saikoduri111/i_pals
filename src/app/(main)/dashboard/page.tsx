
import { PageTitle } from "@/components/common/PageTitle";
import { WalletSummary } from "@/components/dashboard/WalletSummary";
import { StockList } from "@/components/dashboard/StockList";
import { AnalyzedStockList } from "@/components/dashboard/AnalyzedStockList";
import { LayoutDashboard, Lightbulb, Landmark } from "lucide-react"; // Added Landmark

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <PageTitle 
        title="Dashboard" 
        icon={LayoutDashboard}
        description="Oversee your trading activity, market movements, and stock analysis."
      />
      
      {/* Section 1: Wallet Summary */}
      <div className="mb-8"> {/* Added margin-bottom for spacing */}
        <h2 className="text-xl font-semibold mb-4 text-foreground flex items-center">
          <Landmark className="mr-2 h-5 w-5 text-primary" /> Wallet Overview
        </h2>
        <WalletSummary />
      </div>
      
      {/* Section 2: Grid for Hot Stocks and Market Stocks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1: Hot Stocks Analysis */}
        <div className="lg:col-span-1 space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-4 text-foreground flex items-center">
              <Lightbulb className="mr-2 h-5 w-5 text-primary" /> Hot Stocks Analysis
            </h2>
            <AnalyzedStockList />
          </div>
        </div>
        
        {/* Column 2 & 3: Market Stocks */}
        <div className="lg:col-span-2 order-first lg:order-none"> {/* order-first for small screens can be re-evaluated if needed */}
          <h2 className="text-xl font-semibold mb-4 text-foreground">Market Stocks</h2>
          <StockList />
        </div>
      </div>
    </div>
  );
}
