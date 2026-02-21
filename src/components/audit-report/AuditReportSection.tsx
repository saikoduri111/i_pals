
"use client";

import React, { useState, useMemo } from 'react';
import { useAuditReportData } from "@/hooks/useAuditReportData";
import { useStockPrices } from "@/hooks/useStockPrices";
import { DailyReportCard } from "./DailyReportCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { CalendarIcon, Download, Info } from "lucide-react";
import Papa from 'papaparse';
import type { DailyAnalysisReport, AnalyzedStock, NiftyPriceData, StockNewsItem } from "@/types";
import { format, addDays, eachDayOfInterval, isValid, parseISO } from 'date-fns';
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from '@/lib/utils';
import { db } from "@/config/firebase";
import { doc, getDoc } from "firebase/firestore";
import { FIRESTORE_COLLECTIONS } from '@/lib/constants';
import { formatCurrency } from '@/lib/formatters';


const REPORT_DAYS_RANGE_CSV = 35; 
const TOP_N_STOCKS_FOR_DISPLAY = 8;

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
        }
      } catch (e) {
        // console.warn(`Error parsing date for news item in stock ${stock.symbol}: ${item.content.pubDate}`, e);
      }
    }
  }
  return latestDate;
};

export function AuditReportSection() {
  const [selectedAnalysisDate, setSelectedAnalysisDate] = useState<Date | undefined>(undefined);
  const formattedSelectedDate = selectedAnalysisDate ? format(selectedAnalysisDate, "yyyy-MM-dd") : null;
  const [orderByLatestNews, setOrderByLatestNews] = useState(false);

  // useAuditReportData now fetches ALL stocks for the selected date
  const { auditReport: rawAuditReportData, isLoading: isLoadingAudit, error: auditError } = useAuditReportData(formattedSelectedDate);
  const { stockPrices: currentStockPrices, isLoading: isLoadingCurrentPrices, error: currentPricesError } = useStockPrices(); 

  const [isDownloading, setIsDownloading] = useState(false);

  const isLoading = isLoadingAudit || (!!selectedAnalysisDate && isLoadingCurrentPrices);
  const error = auditError || currentPricesError;

  const handleDateSelect = (date: Date | undefined) => {
    setSelectedAnalysisDate(date);
  };

  const fetchPricesForDate = async (dateStr: string): Promise<NiftyPriceData | null> => {
    try {
      const pricesDocRef = doc(db, FIRESTORE_COLLECTIONS.NIFTY_PRICES, dateStr);
      const docSnap = await getDoc(pricesDocRef);
      if (docSnap.exists()) {
        return docSnap.data() as NiftyPriceData;
      }
      return null;
    } catch (e) {
      console.error(`Failed to fetch prices for ${dateStr}:`, e);
      return null;
    }
  };

  const reportForDisplay: DailyAnalysisReport | null = useMemo(() => {
    if (!rawAuditReportData || !rawAuditReportData.stocks || rawAuditReportData.stocks.length === 0) {
      return null;
    }

    let processedStocks = [...rawAuditReportData.stocks]; 

    if (orderByLatestNews) {
      processedStocks.sort((a, b) => {
        const aDate = getLatestNewsDate(a);
        const bDate = getLatestNewsDate(b);
        if (aDate && bDate) {
          const dateDiff = bDate.getTime() - aDate.getTime();
          if (dateDiff !== 0) return dateDiff;
          return b.growthChanceWithNews - a.growthChanceWithNews;
        } else if (bDate) { return 1; } 
        else if (aDate) { return -1; } 
        return b.growthChanceWithNews - a.growthChanceWithNews;
      });
    } else {
      // Default sort (already done by hook, but ensure if logic changes)
      processedStocks.sort((a, b) => b.growthChanceWithNews - a.growthChanceWithNews);
    }

    const topNStocks = processedStocks.slice(0, TOP_N_STOCKS_FOR_DISPLAY);

    return {
      ...rawAuditReportData, 
      stocks: topNStocks, 
    };
  }, [rawAuditReportData, orderByLatestNews]);


  const handleDownloadCsv = async () => {
    if (!reportForDisplay || !reportForDisplay.stocks.length || !selectedAnalysisDate) {
      alert("Please select an analysis date for which data is available, and ensure stocks are loaded.");
      return;
    }
    setIsDownloading(true);

    const topStocksForCsv = reportForDisplay.stocks; 
    const startDate = selectedAnalysisDate;
    const endDate = addDays(startDate, REPORT_DAYS_RANGE_CSV - 1);
    const dateInterval = eachDayOfInterval({ start: startDate, end: endDate });
    const dateColumns = dateInterval.map(d => format(d, "yyyy-MM-dd"));

    const historicalPricesMap = new Map<string, NiftyPriceData | null>();
    for (const dateStr of dateColumns) {
      const prices = await fetchPricesForDate(dateStr);
      historicalPricesMap.set(dateStr, prices);
    }

    const csvData: any[] = [];
    const headers = ["Stock Symbol", "Stock Name", "Analysis Date", ...dateColumns.map(d => `Price on ${d}`)];
    
    topStocksForCsv.forEach(stock => {
      const row: Record<string, any> = {
        "Stock Symbol": stock.symbol,
        "Stock Name": stock.name,
        "Analysis Date": reportForDisplay.date, 
      };
      dateColumns.forEach(dateStr => {
        const dailyPrices = historicalPricesMap.get(dateStr);
        const price = dailyPrices && dailyPrices[stock.symbol] !== undefined ? formatCurrency(dailyPrices[stock.symbol]) : "N/A";
        row[`Price on ${dateStr}`] = price;
      });
      csvData.push(row);
    });
    
    const csv = Papa.unparse({ fields: headers, data: csvData });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `audit_report_${format(startDate, "yyyyMMdd")}_to_${format(endDate, "yyyyMMdd")}.csv`);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    setIsDownloading(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 p-4 border rounded-lg shadow-sm bg-card">
        <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant={"outline"}
                  className={cn(
                    "w-full sm:w-[280px] justify-start text-left font-normal",
                    !selectedAnalysisDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedAnalysisDate ? format(selectedAnalysisDate, "PPP") : <span>Pick an analysis date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={selectedAnalysisDate}
                  onSelect={handleDateSelect}
                  initialFocus
                  disabled={(date) => date > new Date() || date < new Date("2020-01-01")}
                />
              </PopoverContent>
            </Popover>
        </div>
        <div className="flex items-center space-x-2">
          <Switch
            id="audit-order-by-news-date"
            checked={orderByLatestNews}
            onCheckedChange={setOrderByLatestNews}
            disabled={!reportForDisplay || reportForDisplay.stocks.length === 0}
          />
          <Label htmlFor="audit-order-by-news-date" className="text-sm whitespace-nowrap">Order by latest news</Label>
        </div>
        <Button onClick={handleDownloadCsv} disabled={!reportForDisplay || !reportForDisplay.stocks.length || isDownloading}>
          {isDownloading ? "Downloading..." : <><Download className="mr-2 h-4 w-4" /> Download Report (CSV)</>}
        </Button>
      </div>

      {isLoading && (
        <div className="space-y-6">
          <Skeleton className="h-10 w-full mb-4" />
          <div className="p-4 border rounded-lg shadow">
            <Skeleton className="h-6 w-1/3 mb-4" />
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, j) => (
                <Skeleton key={j} className="h-24 w-full rounded-md" />
              ))}
            </div>
          </div>
        </div>
      )}

      {!isLoading && error && (
        <Alert variant="destructive">
          <AlertTitle>Error Loading Audit Data</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {!isLoading && !error && !selectedAnalysisDate && (
         <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle>Select a Date</AlertTitle>
          <AlertDescription>
            Please select an analysis date to view the audit report.
          </AlertDescription>
        </Alert>
      )}
      
      {!isLoading && !error && selectedAnalysisDate && !reportForDisplay && (
         <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle>No Audit Data Available</AlertTitle>
          <AlertDescription>
            No analysis data found for {format(selectedAnalysisDate, "PPP")}. Please select another date or check if data exists for this day.
          </AlertDescription>
        </Alert>
      )}

      {!isLoading && !error && reportForDisplay && reportForDisplay.stocks.length > 0 && (
        <DailyReportCard 
          report={reportForDisplay} 
          currentStockPrices={currentStockPrices || {}}
        />
      )}
      
      {!isLoading && !error && reportForDisplay && reportForDisplay.stocks.length === 0 && selectedAnalysisDate && (
         <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle>No Stocks to Display</AlertTitle>
          <AlertDescription>
            After applying filters or sorting, no "Hot Stocks" were found for the selected date: {format(selectedAnalysisDate, "PPP")}. This could also mean no analysis data was recorded for this day.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
