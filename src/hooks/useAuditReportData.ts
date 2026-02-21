
"use client";

import { doc, getDoc } from "firebase/firestore";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/config/firebase";
import type { DailyAnalysisReport, AnalyzedStock } from "@/types";
import { FIRESTORE_COLLECTIONS } from "@/lib/constants";

// This hook now fetches ALL analyzed stocks for the given date.
// The sorting and slicing to top N will be handled by the component.
async function fetchAllAnalyzedStocksForDate(dateStr: string | null): Promise<DailyAnalysisReport | null> {
  if (!dateStr) {
    return null;
  }

  const analysisDocRef = doc(db, FIRESTORE_COLLECTIONS.ANALYZED_STOCKS, dateStr);

  try {
    const docSnap = await getDoc(analysisDocRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      // Expect data.stocks to be an array of all analyzed stocks for that day
      if (data && Array.isArray(data.stocks)) {
        return {
          date: dateStr,
          stocks: data.stocks as AnalyzedStock[], // Return all stocks
        };
      }
    }
    console.warn(`Analyzed stock data for ${dateStr} not found or not in expected array format.`);
    return null;
  } catch (error) {
    console.error(`Error fetching audit report data for ${dateStr}:`, error);
    throw new Error(`Failed to fetch audit report data for ${dateStr}.`);
  }
}

export function useAuditReportData(selectedDate: string | null) {
  const { 
    data: auditReportWithAllStocks, 
    isLoading, 
    error, 
    refetch 
  } = useQuery<DailyAnalysisReport | null, Error>({
    queryKey: ["auditReportAllStocks", selectedDate], 
    queryFn: () => fetchAllAnalyzedStocksForDate(selectedDate),
    enabled: !!selectedDate,
    staleTime: 1000 * 60 * 60, // Cache for 1 hour
    refetchOnWindowFocus: false, 
  });

  return {
    auditReport: auditReportWithAllStocks, // This now contains all stocks for the day
    isLoading,
    error,
    refetchAuditReport: refetch,
  };
}
