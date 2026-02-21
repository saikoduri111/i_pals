
"use client";

import type { AnalyzedStock, StockNewsItem } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { TrendingUp, TrendingDown, Info, Newspaper, Sparkles, MessageSquareText, Link as LinkIcon, Percent } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { Progress } from "@/components/ui/progress";

interface AuditedStockItemProps {
  stock: AnalyzedStock;
  currentPrice?: number; // Current market price for P/L calculation
}

export function AuditedStockItem({ stock, currentPrice }: AuditedStockItemProps) {
  const priceAtAnalysis = stock.priceAtAnalysis; // This is the price when analysis was done
  const actualCurrentPrice = currentPrice; // Current market price

  let pnlAmount: number | null = null;
  let pnlPercentage: number | null = null;
  let pnlColor = "text-muted-foreground";

  if (typeof priceAtAnalysis === 'number' && typeof actualCurrentPrice === 'number' && priceAtAnalysis > 0) {
    pnlAmount = actualCurrentPrice - priceAtAnalysis;
    pnlPercentage = (pnlAmount / priceAtAnalysis) * 100;
    if (pnlAmount > 0) pnlColor = "text-accent-foreground";
    else if (pnlAmount < 0) pnlColor = "text-destructive";
  }
  
  const logoUrl = `https://placehold.co/32x32.png?text=${stock.symbol.charAt(0)}`;
  const newsToDisplay = stock.newsItems?.slice(0, 2) || [];
  const hasNewsItems = newsToDisplay.length > 0;

  return (
    <Card className="bg-card/60 hover:shadow-md transition-shadow duration-200">
      <CardHeader className="p-3 pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <Image 
              src={logoUrl} 
              alt={`${stock.name} logo`} 
              width={28} height={28} 
              className="rounded-full"
              data-ai-hint="company logo"
            />
            <div>
              <CardTitle className="text-base font-semibold">{stock.symbol}</CardTitle>
              <p className="text-xs text-muted-foreground truncate max-w-[180px]">{stock.name}</p>
            </div>
          </div>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" className="p-1 h-auto">
                <Info className="h-4 w-4 text-muted-foreground hover:text-primary" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-96 text-xs leading-relaxed shadow-xl" side="left" align="start">
              <div className="space-y-3 p-1">
                <div>
                  <p className="font-semibold mb-0.5 flex items-center text-sm">
                    <Sparkles className="h-3.5 w-3.5 mr-1.5 text-primary/80" /> Core Analysis
                  </p>
                  <p className="text-muted-foreground whitespace-pre-wrap">{stock.reasoningNoNews || "N/A"}</p>
                </div>
                <hr className="border-border my-1.5" />
                <div>
                  <p className="font-semibold mb-0.5 flex items-center text-sm">
                    <MessageSquareText className="h-3.5 w-3.5 mr-1.5 text-accent-foreground/90" /> With News/Sentiment
                  </p>
                  <p className="text-muted-foreground whitespace-pre-wrap">{stock.reasoningWithNews || "N/A"}</p>
                </div>
                {hasNewsItems && (
                  <>
                    <hr className="border-border my-1.5" />
                     <div>
                      <p className="font-semibold mb-1 flex items-center text-sm">
                        <Newspaper className="h-3.5 w-3.5 mr-1.5 text-blue-500" /> Recent News Highlights
                      </p>
                      <ul className="space-y-1.5 pl-1">
                        {newsToDisplay.map((newsItem: StockNewsItem) => (
                          <li key={newsItem.id} className="text-muted-foreground">
                            {newsItem.content.clickThroughUrl?.url && newsItem.content.clickThroughUrl.url !== '#' ? (
                              <a 
                                href={newsItem.content.clickThroughUrl.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="hover:text-primary hover:underline flex items-start gap-1.5"
                              >
                                <LinkIcon className="h-3 w-3 mt-0.5 shrink-0" />
                                <span className="line-clamp-2">{newsItem.content.title}</span>
                              </a>
                            ) : (
                              <span className="line-clamp-2">{newsItem.content.title}</span>
                            )}
                            <div className="text-xs text-muted-foreground/80 ml-4">
                              <span>{newsItem.content.provider.displayName}</span>
                              {newsItem.content.pubDate && (
                                <span> - {formatDate(new Date(newsItem.content.pubDate), { month: 'short', day: 'numeric' })}</span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </>
                )}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </CardHeader>
      <CardContent className="p-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
        <div>
          <p className="text-muted-foreground">Price (at Analysis):</p>
          <p className="font-medium">{typeof priceAtAnalysis === 'number' ? formatCurrency(priceAtAnalysis) : "N/A"}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Price (Current Market):</p>
          <p className="font-medium">{typeof actualCurrentPrice === 'number' ? formatCurrency(actualCurrentPrice) : "N/A"}</p>
        </div>
        
        <div className="col-span-2 space-y-1">
            <div className="flex justify-between items-center">
                <p className="text-muted-foreground flex items-center"><Sparkles className="h-3 w-3 mr-1 text-primary/70" /> Core Growth Chance:</p>
                <p className="font-semibold text-primary">{stock.growthChanceNoNews}%</p>
            </div>
            <Progress value={stock.growthChanceNoNews} className="h-1.5" indicatorClassName="bg-primary" />
        </div>

        <div className="col-span-2 space-y-1">
            <div className="flex justify-between items-center">
                <p className="text-muted-foreground flex items-center"><Percent className="h-3 w-3 mr-1 text-accent-foreground/70" /> Growth w/ News:</p>
                <p className="font-bold text-accent-foreground">{stock.growthChanceWithNews}%</p>
            </div>
            <Progress value={stock.growthChanceWithNews} className="h-1.5" />
        </div>

        {(pnlAmount !== null && pnlPercentage !== null) && (
          <div className="col-span-2 pt-1">
            <p className="text-muted-foreground">Hypothetical P/L (since analysis):</p>
            <p className={`font-semibold flex items-center ${pnlColor}`}>
              {pnlAmount !== 0 ? (pnlAmount > 0 ? <TrendingUp className="h-3.5 w-3.5 mr-1" /> : <TrendingDown className="h-3.5 w-3.5 mr-1" />) : null}
              {formatCurrency(pnlAmount)} ({pnlPercentage.toFixed(2)}%)
            </p>
          </div>
        )}
        {pnlAmount === null && <div className="col-span-2 text-muted-foreground text-xs">P/L N/A (missing price data)</div>}
      </CardContent>
    </Card>
  );
}
