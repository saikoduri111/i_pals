"use client";

import { usePortfolio } from "@/hooks/usePortfolio";
import { useStockPrices } from "@/hooks/useStockPrices";
import { PortfolioCard } from "./PortfolioCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Briefcase } from "lucide-react";
import Link from "next/link";
import { Button } from "../ui/button";

export function PortfolioList() {
  const { portfolio, isLoading: isLoadingPortfolio, error: portfolioError } = usePortfolio();
  const { stockPrices, isLoading: isLoadingPrices, error: pricesError } = useStockPrices();

  const isLoading = isLoadingPortfolio || isLoadingPrices;
  const error = portfolioError || pricesError;

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Error Loading Portfolio</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  }

  if (portfolio.length === 0) {
    return (
      <div className="text-center py-10 border-2 border-dashed border-muted-foreground/30 rounded-lg">
        <Briefcase className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <AlertTitle className="text-xl font-semibold">Your Portfolio is Empty</AlertTitle>
        <AlertDescription className="text-muted-foreground mt-2">
          Start building your portfolio by buying stocks from the dashboard.
        </AlertDescription>
        <Button asChild className="mt-6">
            <Link href="/dashboard">Explore Stocks</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
      {portfolio.map(item => (
        <PortfolioCard 
          key={item.symbol} 
          item={item} 
          currentPrice={stockPrices[item.symbol] || item.avgBuyPrice} 
        />
      ))}
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-8 rounded-full" />
          <div>
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-3 w-24 mt-1" />
          </div>
        </div>
        <Skeleton className="h-4 w-8" />
      </div>
      <Skeleton className="h-4 w-1/3 mt-2" />
      <Skeleton className="h-5 w-1/2" />
      <Skeleton className="h-4 w-1/3 mt-1" />
      <Skeleton className="h-5 w-1/2" />
      <Skeleton className="h-8 w-full mt-3" />
    </div>
  );
}
