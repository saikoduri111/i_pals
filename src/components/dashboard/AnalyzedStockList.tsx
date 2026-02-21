
"use client";

import { useAnalyzedStocks } from "@/hooks/useAnalyzedStocks";
import { useStockPrices } from "@/hooks/useStockPrices";
import { AnalyzedStockCard } from "./AnalyzedStockCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Lightbulb, Search } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import type { AnalyzedStock } from "@/types";
import { isValid } from 'date-fns';

const ITEMS_PER_PAGE = 7; 
const DEBOUNCE_DELAY = 300; 

// Helper function to get the latest news date from a stock's news items
const getLatestNewsDate = (stock: AnalyzedStock): Date | null => {
  if (!stock.newsItems || stock.newsItems.length === 0) {
    return null;
  }
  let latestDate: Date | null = null;
  for (const item of stock.newsItems) {
    if (item.content?.pubDate) {
      try {
        const currentDate = new Date(item.content.pubDate);
        if (isValid(currentDate)) {
          if (!latestDate || currentDate.getTime() > latestDate.getTime()) {
            latestDate = currentDate;
          }
        } else {
          // console.warn(`Invalid date format for news item in stock ${stock.symbol}: ${item.content.pubDate}`);
        }
      } catch (e) {
        // console.warn(`Error parsing date for news item in stock ${stock.symbol}: ${item.content.pubDate}`, e);
      }
    }
  }
  return latestDate;
};

export function AnalyzedStockList() {
  const { analyzedStocks: allAnalyzedStocks, isLoading: isLoadingAnalysis, error: analysisError } = useAnalyzedStocks();
  const { stockPrices, isLoading: isLoadingPrices, error: pricesError } = useStockPrices();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [orderByLatestNews, setOrderByLatestNews] = useState(false);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setCurrentPage(1); 
    }, DEBOUNCE_DELAY);

    return () => {
      clearTimeout(handler);
    };
  }, [searchTerm]);

  const isLoading = isLoadingAnalysis || isLoadingPrices;
  const error = analysisError || pricesError;

  const filteredAndSortedStocks = useMemo(() => {
    let processedStocks = [...allAnalyzedStocks]; // allAnalyzedStocks is already sorted by growthChanceWithNews descending

    if (orderByLatestNews) {
      // When "Order by latest news" is ON:
      // 1. Primary sort: Latest news date (descending - newest first). Stocks with news come before stocks without.
      // 2. Secondary sort: growthChanceWithNews (descending - highest first).
      processedStocks.sort((a, b) => {
        const aDate = getLatestNewsDate(a);
        const bDate = getLatestNewsDate(b);

        if (aDate && bDate) { // Both have news
          const dateDiff = bDate.getTime() - aDate.getTime();
          if (dateDiff !== 0) return dateDiff; // Sort by date if different
          // Dates are the same, fall through to sort by growth chance
        } else if (bDate) {
          return 1; // b has news, a doesn't. b comes before a.
        } else if (aDate) {
          return -1; // a has news, b doesn't. a comes before b.
        }
        // If news dates are effectively the same (e.g., both null, or both same date and handled above),
        // or one had news and was prioritized,
        // THEN, sort by growthChanceWithNews (descending).
        return b.growthChanceWithNews - a.growthChanceWithNews;
      });
    }
    // If orderByLatestNews is false, processedStocks retains the default sort (by growthChanceWithNews only)
    // because allAnalyzedStocks was already sorted that way.

    // Apply search filtering
    if (!debouncedSearchTerm) {
      return processedStocks;
    }
    const lowerCaseSearchTerm = debouncedSearchTerm.toLowerCase();
    return processedStocks.filter(stock =>
      stock.symbol.toLowerCase().includes(lowerCaseSearchTerm) ||
      stock.name.toLowerCase().includes(lowerCaseSearchTerm)
    );
  }, [allAnalyzedStocks, orderByLatestNews, debouncedSearchTerm]);

  const totalPages = useMemo(() => {
    if (!filteredAndSortedStocks || filteredAndSortedStocks.length === 0) return 1;
    return Math.ceil(filteredAndSortedStocks.length / ITEMS_PER_PAGE);
  }, [filteredAndSortedStocks]);

  const itemsToDisplay = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return filteredAndSortedStocks.slice(startIndex, endIndex);
  }, [filteredAndSortedStocks, currentPage]);

  const handlePreviousPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-full mb-3" /> 
        <Skeleton className="h-8 w-1/2 mb-3" /> {/* Skeleton for toggle switch */}
        <Skeleton className="h-6 w-3/4 mb-2" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="rounded-lg border bg-card text-card-foreground shadow-sm p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Skeleton className="h-6 w-6 rounded-full" />
                <div>
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-3 w-20 mt-1" />
                </div>
              </div>
              <Skeleton className="h-4 w-4" />
            </div>
            <div className="flex justify-between mt-1">
                <Skeleton className="h-4 w-12" /> 
                <Skeleton className="h-4 w-10" />
            </div>
            <Skeleton className="h-2 w-full mt-1" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Error Loading Analysis/Prices</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  }
  
  if (allAnalyzedStocks.length === 0 && !isLoadingAnalysis) {
    return (
      <>
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            type="search"
            placeholder="Search analyzed stocks..."
            className="pl-9 h-9 text-sm" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            disabled 
          />
        </div>
         <div className="flex items-center space-x-2 mb-3">
          <Switch
            id="order-by-news-date"
            checked={orderByLatestNews}
            onCheckedChange={setOrderByLatestNews}
            disabled
          />
          <Label htmlFor="order-by-news-date" className="text-sm text-muted-foreground">Order by latest news</Label>
        </div>
        <Alert>
          <Lightbulb className="h-4 w-4" />
          <AlertTitle>No Stock Analysis Available</AlertTitle>
          <AlertDescription>
            Stock analysis for today is not yet available or no stocks met the high potential criteria. Please check back later.
          </AlertDescription>
        </Alert>
      </>
    );
  }
  
  if (Object.keys(stockPrices).length === 0 && !isLoadingPrices && allAnalyzedStocks.length > 0) {
     return (
      <>
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            type="search"
            placeholder="Search analyzed stocks..."
            className="pl-9 h-9 text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center space-x-2 mb-3">
          <Switch
            id="order-by-news-date"
            checked={orderByLatestNews}
            onCheckedChange={setOrderByLatestNews}
          />
          <Label htmlFor="order-by-news-date" className="text-sm">Order by latest news</Label>
        </div>
        <Alert variant="destructive">
          <Lightbulb className="h-4 w-4" />
          <AlertTitle>Price Data Missing</AlertTitle>
          <AlertDescription>
            Analysis is available, but current prices could not be loaded for these stocks.
          </AlertDescription>
        </Alert>
      </>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-3">
        <div className="relative flex-grow">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            type="search"
            placeholder="Search analyzed stocks..."
            className="pl-9 h-9 text-sm w-full" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center space-x-2 shrink-0">
          <Switch
            id="order-by-news-date"
            checked={orderByLatestNews}
            onCheckedChange={setOrderByLatestNews}
          />
          <Label htmlFor="order-by-news-date" className="text-sm whitespace-nowrap">Order by latest news</Label>
        </div>
      </div>

      {filteredAndSortedStocks.length === 0 && debouncedSearchTerm && (
        <Alert>
          <AlertTitle>No Matches Found</AlertTitle>
          <AlertDescription>
            Your search for &quot;{debouncedSearchTerm}&quot; did not match any analyzed stocks.
          </AlertDescription>
        </Alert>
      )}

      {itemsToDisplay.map(stock => (
        <AnalyzedStockCard 
          key={stock.symbol} 
          stock={stock} 
          currentPrice={stockPrices[stock.symbol]}
        />
      ))}

      {filteredAndSortedStocks.length > 0 && totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePreviousPage}
            disabled={currentPage === 1}
          >
            Prev
          </Button>
          <span className="text-xs text-muted-foreground">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={handleNextPage}
            disabled={currentPage === totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

    