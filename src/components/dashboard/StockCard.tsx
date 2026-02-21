
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/formatters";
import type { Stock } from "@/types";
import { ShoppingCart } from "lucide-react";
import Image from "next/image";
import { BuyStockDialog } from "@/components/common/BuyStockDialog";

interface StockCardProps {
  stock: Stock; // Assumes stock.price is populated and stock includes name & symbol
}

export function StockCard({ stock }: StockCardProps) {
  const companyName = stock.name; // Directly use from prop
  const logoUrl = `https://placehold.co/40x40.png?text=${stock.symbol.charAt(0)}`;

  return (
    <Card className="shadow-md hover:shadow-xl transition-shadow duration-200 rounded-lg overflow-hidden flex flex-col">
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
              <CardTitle className="text-lg font-semibold">{stock.symbol}</CardTitle>
              <p className="text-xs text-muted-foreground truncate max-w-[150px]">{companyName}</p>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4 flex-grow">
        <div className="flex items-baseline text-2xl font-bold text-foreground">
          {formatCurrency(stock.price || 0)}
          {/* Placeholder for price change, if available */}
          {/* <span className="ml-2 text-sm font-medium text-green-500 flex items-center">
            <TrendingUp className="h-4 w-4 mr-1" /> +1.25%
          </span> */}
        </div>
        <p className="text-xs text-muted-foreground mt-1">End of Day Price</p>
      </CardContent>
      <CardFooter className="p-4 bg-muted/30">
        {stock.price !== undefined && stock.price > 0 ? (
           <BuyStockDialog stock={stock}>
            <Button size="sm" className="w-full">
              <ShoppingCart className="mr-2 h-4 w-4" /> Buy
            </Button>
          </BuyStockDialog>
        ) : (
          <Button size="sm" className="w-full" disabled>
            Price Unavailable
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
