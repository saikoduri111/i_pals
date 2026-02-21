
"use client";

import { useStockPrices } from "@/hooks/useStockPrices";
import { NIFTY500_STOCKS_UNIQUE } from "@/lib/constants";
import type { Stock } from "@/types";
import { StockCard } from "./StockCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";

const DEBOUNCE_DELAY = 300; // milliseconds
const ITEMS_PER_PAGE = 10; // Changed from 30 to 10

export function StockList() {
  const { stockPrices, isLoading, error } = useStockPrices();
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setCurrentPage(1); // Reset to first page on new search
    }, DEBOUNCE_DELAY);

    return () => {
      clearTimeout(handler);
    };
  }, [searchTerm]);

  const stocksWithPrices: Stock[] = useMemo(() => {
    return NIFTY500_STOCKS_UNIQUE.map(stock => ({
      ...stock,
      price: stockPrices[stock.symbol],
    }));
  }, [stockPrices]);

  const filteredStocks = useMemo(() => {
    if (!debouncedSearchTerm) {
      return stocksWithPrices;
    }
    const lowerCaseSearchTerm = debouncedSearchTerm.toLowerCase();
    return stocksWithPrices.filter(stock =>
      stock.symbol.toLowerCase().includes(lowerCaseSearchTerm) ||
      (stock.name && stock.name.toLowerCase().includes(lowerCaseSearchTerm))
    );
  }, [debouncedSearchTerm, stocksWithPrices]);

  const totalPages = Math.ceil(filteredStocks.length / ITEMS_PER_PAGE);

  const itemsToDisplay = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return filteredStocks.slice(startIndex, endIndex);
  }, [filteredStocks, currentPage]);

  const handlePreviousPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages || 1)); // Ensure totalPages is at least 1
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full max-w-sm mb-4" />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4"> 
          {/* Adjusted grid for potentially fewer columns if Market Stocks section is narrower */}
          {Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => ( // Show skeleton for ITEMS_PER_PAGE
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Error Loading Stocks</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  }
  
  if (Object.keys(stockPrices).length === 0 && !isLoading && !error) {
     return (
      <Alert>
        <AlertTitle>No Stock Data Available</AlertTitle>
        <AlertDescription>
          Stock prices for today are not yet available. Please check back later or ensure the price fetching script has run.
          The data is typically updated once a day at the end of the trading session.
        </AlertDescription>
      </Alert>
    );
  }

  let content;
  if (itemsToDisplay.length > 0) { // Check itemsToDisplay instead of filteredStocks for direct rendering
    content = (
      <>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
          {/* Adjusted grid for potentially fewer columns if Market Stocks section is narrower */}
          {itemsToDisplay.map(stock => (
            <StockCard key={stock.symbol} stock={stock} />
          ))}
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-center space-x-4 py-4 mt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePreviousPage}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleNextPage}
              disabled={currentPage === totalPages || totalPages === 0}
            >
              Next
            </Button>
          </div>
        )}
      </>
    );
  } else { 
    if (debouncedSearchTerm) { 
      content = (
        <Alert>
          <AlertTitle>No Stocks Found</AlertTitle>
          <AlertDescription>
            Your search for &quot;{debouncedSearchTerm}&quot; did not match any stocks.
          </AlertDescription>
        </Alert>
      );
    } else {
      // This case might occur if NIFTY500_STOCKS_UNIQUE is empty or all stocks are filtered out by other means
      content = (
        <Alert>
          <AlertTitle>No Stocks Available</AlertTitle>
          <AlertDescription>
            There are currently no stocks listed or matching your criteria.
          </AlertDescription>
        </Alert>
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input 
          type="search"
          placeholder="Search stocks by symbol or name..."
          className="pl-10 w-full max-w-md"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      {content}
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
      </div>
      <Skeleton className="h-6 w-1/2" />
      <Skeleton className="h-8 w-full" />
    </div>
  );
}
