
"use client";

import { doc, getDoc } from "firebase/firestore";
import { useQuery } from "@tanstack/react-query";

import { db } from "@/config/firebase";
import { getYYYYMMDD } from "@/lib/formatters";
import type { AnalyzedStock } from "@/types";
import { FIRESTORE_COLLECTIONS } from "@/lib/constants";

async function fetchAnalyzedStocks(): Promise<AnalyzedStock[]> {
  const todayStr = getYYYYMMDD(new Date());
  const analysisDocRef = doc(db, FIRESTORE_COLLECTIONS.ANALYZED_STOCKS, todayStr);
  
  try {
    const docSnap = await getDoc(analysisDocRef);
    if (docSnap.exists()) {
      const data = docSnap.data()?.stocks as AnalyzedStock[]; 
      if (Array.isArray(data)) {
        // Sort by the overall growth chance (with news/sentiment)
        return data.sort((a, b) => b.growthChanceWithNews - a.growthChanceWithNews);
      }
      console.warn(`Analyzed stocks for ${todayStr} is not in the expected array format.`);
      return [];
    } else {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = getYYYYMMDD(yesterday);
      const yesterdayAnalysisDocRef = doc(db, FIRESTORE_COLLECTIONS.ANALYZED_STOCKS, yesterdayStr);
      const yesterdayDocSnap = await getDoc(yesterdayAnalysisDocRef);
      if (yesterdayDocSnap.exists()) {
        const data = yesterdayDocSnap.data()?.stocks as AnalyzedStock[];
         if (Array.isArray(data)) {
          return data.sort((a, b) => b.growthChanceWithNews - a.growthChanceWithNews);
        }
      }
      console.warn(`Analyzed stock data for ${todayStr} and ${yesterdayStr} not found.`);
      return [];
    }
  } catch (error) {
    console.error("Error fetching analyzed stocks:", error);
    throw new Error("Failed to fetch analyzed stock data.");
  }
}

export function useAnalyzedStocks() {
  const { data: analyzedStocks, isLoading, error, refetch } = useQuery<AnalyzedStock[], Error>({
    queryKey: ["analyzedStocks", getYYYYMMDD(new Date())], 
    queryFn: fetchAnalyzedStocks,
    staleTime: 1000 * 60 * 30, 
    refetchOnWindowFocus: false, 
  });

  return {
    analyzedStocks: analyzedStocks || [],
    isLoading,
    error,
    refetchAnalyzedStocks: refetch,
  };
}
