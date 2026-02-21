
"use client";

import type { AnalyzedStock, StockNewsItem } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Info, Newspaper, MessageSquareText, Sparkles, TrendingUp, Link as LinkIcon } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import Image from "next/image";
import { formatCurrency, formatDate } from "@/lib/formatters";

interface AnalyzedStockCardProps {
  stock: AnalyzedStock;
  currentPrice?: number;
}

export function AnalyzedStockCard({ stock, currentPrice }: AnalyzedStockCardProps) {
  const logoUrl = `https://placehold.co/32x32.png?text=${stock.symbol.charAt(0)}`;
  
  // Prepare news items for display, ensuring it's always an array
  const newsToDisplay = stock.newsItems?.slice(0, 3) || [];
  const hasActualNews = newsToDisplay.length > 0;

  return (
    <Card className="shadow-md hover:shadow-lg transition-shadow duration-200 rounded-lg overflow-hidden flex flex-col bg-card/80">
      <CardHeader className="p-3 pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
             <Image 
              src={logoUrl} 
              alt={`${stock.name} logo`} 
              width={24} height={24} 
              className="rounded-full"
              data-ai-hint="company logo"
            />
            <div className="flex-1">
              <div className="flex items-baseline gap-2">
                <CardTitle className="text-base font-semibold">{stock.symbol}</CardTitle>
                {currentPrice !== undefined && (
                  <span className="text-xs font-medium text-foreground">
                    {formatCurrency(currentPrice)}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate max-w-[150px] sm:max-w-[180px]">{stock.name}</p>
            </div>
          </div>
          <TooltipProvider>
            <Tooltip delayDuration={100}>
              <TooltipTrigger asChild>
                <Info className="h-4 w-4 text-muted-foreground hover:text-foreground cursor-help shrink-0 ml-1" />
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-md text-xs p-3 bg-popover text-popover-foreground shadow-lg leading-relaxed">
                <div className="space-y-2">
                  <div>
                    <p className="font-semibold mb-0.5 flex items-center">
                      <Sparkles className="h-3.5 w-3.5 mr-1.5 text-primary/80" /> Core Analysis Reasoning:
                    </p>
                    <p className="text-muted-foreground whitespace-pre-wrap">{stock.reasoningNoNews || "N/A"}</p>
                  </div>
                  <hr className="border-border my-1.5" />
                  <div>
                    <p className="font-semibold mb-0.5 flex items-center">
                      <MessageSquareText className="h-3.5 w-3.5 mr-1.5 text-accent-foreground/90" /> News & Sentiment Impact:
                    </p>
                    <p className="text-muted-foreground whitespace-pre-wrap">{stock.reasoningWithNews || "N/A"}</p>
                  </div>

                  {/* Section for Recent News */}
                  {hasActualNews ? (
                    <>
                      <hr className="border-border my-1.5" />
                      <div>
                        <p className="font-semibold mb-1 flex items-center">
                          <Newspaper className="h-3.5 w-3.5 mr-1.5 text-blue-500" /> Recent News:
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
                                  <span>{newsItem.content.title}</span>
                                </a>
                              ) : (
                                <span>{newsItem.content.title}</span>
                              )}
                              <div className="text-xs text-muted-foreground/80 ml-4">
                                <span>{newsItem.content.provider.displayName}</span>
                                {newsItem.content.pubDate && (
                                  <span> - {formatDate(new Date(newsItem.content.pubDate), { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  ) : (
                    // This block executes if newsToDisplay is an empty array
                    <>
                      <hr className="border-border my-1.5" />
                      <div>
                        <p className="font-semibold mb-0.5 flex items-center">
                          <Newspaper className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" /> Recent News:
                        </p>
                        <p className="text-muted-foreground whitespace-pre-wrap">
                          No specific news items found for this stock.
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </CardHeader>
      <CardContent className="p-3 pt-0 flex-grow space-y-2">
        <div>
          <div className="flex justify-between items-baseline mb-0.5">
            <p className="text-xs text-muted-foreground flex items-center">
              <Sparkles className="h-3 w-3 mr-1 text-primary/70" /> Core Analysis
            </p>
            <p className="text-sm font-semibold text-primary">{stock.growthChanceNoNews}%</p>
          </div>
        </div>
        <div className="mb-1">
          <div className="flex justify-between items-baseline mb-0.5">
            <p className="text-xs text-muted-foreground flex items-center">
               <TrendingUp className="h-3 w-3 mr-1 text-accent-foreground/70" /> With News/Sentiment
            </p>
            <p className="text-sm font-bold text-accent-foreground">{stock.growthChanceWithNews}%</p>
          </div>
          <Progress value={stock.growthChanceWithNews} className="h-2" />
        </div>
      </CardContent>
    </Card>
  );
}
