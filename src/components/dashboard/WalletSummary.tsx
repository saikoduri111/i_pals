"use client";

import { Landmark, TrendingUp, TrendingDown, PiggyBank } from "lucide-react";
import { useWallet } from "@/hooks/useWallet";
import { usePortfolio } from "@/hooks/usePortfolio"; // We'll create this hook
import { useStockPrices } from "@/hooks/useStockPrices"; // We'll create this hook
import { formatCurrency } from "@/lib/formatters";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function WalletSummary() {
  const { walletBalance, isLoading: isLoadingWallet } = useWallet();
  const { portfolio, isLoading: isLoadingPortfolio, totalInvestedValue } = usePortfolio();
  const { stockPrices, isLoading: isLoadingPrices } = useStockPrices();

  const isLoading = isLoadingWallet || isLoadingPortfolio || isLoadingPrices;

  const currentPortfolioValue = portfolio.reduce((acc, item) => {
    const currentPrice = stockPrices[item.symbol] || item.avgBuyPrice; // Fallback to avgBuyPrice if current not found
    return acc + currentPrice * item.quantity;
  }, 0);
  
  const totalReturns = currentPortfolioValue - totalInvestedValue;

  if (isLoading) {
    return (
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center text-xl">
            <Landmark className="mr-2 h-6 w-6 text-primary" />
            Wallet Overview
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="space-y-1">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-6 w-1/2" />
          </div>
          <div className="space-y-1">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-6 w-1/2" />
          </div>
          <div className="space-y-1">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-6 w-1/2" />
          </div>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card className="shadow-lg rounded-xl">
      <CardHeader>
        <CardTitle className="flex items-center text-xl font-semibold">
          <Landmark className="mr-3 h-6 w-6 text-primary" />
          Wallet Overview
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-6">
        <div className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Available Funds</p>
            <p className="text-2xl font-bold text-primary">{formatCurrency(walletBalance)}</p>
          </div>
          <PiggyBank className="h-8 w-8 text-primary" />
        </div>
        
        <div className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Total Invested</p>
            <p className="text-2xl font-bold">{formatCurrency(totalInvestedValue)}</p>
          </div>
           {/* Consider an icon for invested amount */}
        </div>

        <div className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Total Returns</p>
            <p className={`text-2xl font-bold ${totalReturns >= 0 ? 'text-accent-foreground' : 'text-destructive'}`}>
              {formatCurrency(totalReturns)}
            </p>
          </div>
          {totalReturns >= 0 ? (
            <TrendingUp className="h-8 w-8 text-accent-foreground" />
          ) : (
            <TrendingDown className="h-8 w-8 text-destructive" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
