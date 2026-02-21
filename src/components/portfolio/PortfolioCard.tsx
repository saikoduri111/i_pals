
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/formatters";
import type { PortfolioItem } from "@/types";
import { TrendingUp, TrendingDown, Briefcase, MinusCircle } from "lucide-react";
import Image from "next/image";
import { SellStockDialog } from "@/components/common/SellStockDialog";
import { NIFTY500_STOCKS_UNIQUE } from "@/lib/constants"; // Updated import

interface PortfolioCardProps {
  item: PortfolioItem;
  currentPrice?: number;
}

export function PortfolioCard({ item, currentPrice = item.avgBuyPrice }: PortfolioCardProps) {
  const stockMeta = NIFTY500_STOCKS_UNIQUE.find(s => s.symbol === item.symbol); // Updated constant
  const companyName = item.name || stockMeta?.name || item.symbol; // Use item.name if available
  const logoUrl = `https://placehold.co/40x40.png?text=${item.symbol.charAt(0)}`;

  const currentValue = currentPrice * item.quantity;
  const totalBuyValue = item.avgBuyPrice * item.quantity;
  const profitLoss = currentValue - totalBuyValue;
  const profitLossPercentage = totalBuyValue !== 0 ? (profitLoss / totalBuyValue) * 100 : 0;

  return (
    <Card className="shadow-md hover:shadow-lg transition-shadow duration-200 rounded-lg overflow-hidden flex flex-col">
      <CardHeader className="p-4">
        <div className="flex items-center justify-between">
           <div className="flex items-center gap-3">
            <Image 
              src={logoUrl} 
              alt={`${companyName} logo`} 
              width={32} height={32} 
              className="rounded-full"
              data-ai-hint="company logo"
            />
            <div>
              <CardTitle className="text-lg font-semibold">{item.symbol}</CardTitle>
              <p className="text-xs text-muted-foreground truncate max-w-[150px]">{companyName}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Qty</p>
            <p className="font-semibold">{item.quantity}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4 flex-grow space-y-3">
        <div>
          <p className="text-xs text-muted-foreground">Avg. Buy Price</p>
          <p className="font-medium">{formatCurrency(item.avgBuyPrice)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Current Price</p>
          <p className="font-medium">{formatCurrency(currentPrice)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Total Invested</p>
          <p className="font-medium">{formatCurrency(totalBuyValue)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Current Value</p>
          <p className="font-medium">{formatCurrency(currentValue)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Profit/Loss</p>
          <div className={`flex items-center font-semibold ${profitLoss >= 0 ? 'text-accent-foreground' : 'text-destructive'}`}>
            {profitLoss >= 0 ? <TrendingUp className="h-4 w-4 mr-1" /> : <TrendingDown className="h-4 w-4 mr-1" />}
            {formatCurrency(profitLoss)} ({profitLossPercentage.toFixed(2)}%)
          </div>
        </div>
      </CardContent>
      <CardFooter className="p-4 bg-muted/30">
         <SellStockDialog item={item} currentPrice={currentPrice}>
            <Button size="sm" variant="outline" className="w-full">
                <MinusCircle className="mr-2 h-4 w-4" /> Sell
            </Button>
        </SellStockDialog>
      </CardFooter>
    </Card>
  );
}

    