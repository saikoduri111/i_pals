"use client";

import { doc, getDoc } from "firebase/firestore";
import { useQuery } from "@tanstack/react-query";

import { db } from "@/config/firebase";
import { getYYYYMMDD } from "@/lib/formatters";
import type { NiftyPriceData } from "@/types";
import { FIRESTORE_COLLECTIONS } from "@/lib/constants";

async function fetchStockPrices(): Promise<NiftyPriceData> {
  // Attempt to fetch for today. In a real app, might need fallback to previous day if today's not available.
  const todayStr = getYYYYMMDD(new Date());
  const pricesDocRef = doc(db, FIRESTORE_COLLECTIONS.NIFTY_PRICES, todayStr);
  
  try {
    const docSnap = await getDoc(pricesDocRef);
    if (docSnap.exists()) {
      return docSnap.data() as NiftyPriceData;
    } else {
      // Try fetching for yesterday if today's prices are not available
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = getYYYYMMDD(yesterday);
      const yesterdayPricesDocRef = doc(db, FIRESTORE_COLLECTIONS.NIFTY_PRICES, yesterdayStr);
      const yesterdayDocSnap = await getDoc(yesterdayPricesDocRef);
      if (yesterdayDocSnap.exists()) {
        return yesterdayDocSnap.data() as NiftyPriceData;
      }
      console.warn(`Stock prices for ${todayStr} and ${yesterdayStr} not found.`);
      return {};
    }
  } catch (error) {
    console.error("Error fetching stock prices:", error);
    throw new Error("Failed to fetch stock prices.");
  }
}

export function useStockPrices() {
  const { data: stockPrices, isLoading, error, refetch } = useQuery<NiftyPriceData, Error>({
    queryKey: ["stockPrices", getYYYYMMDD(new Date())], // Query key includes date to refetch if date changes
    queryFn: fetchStockPrices,
    staleTime: 1000 * 60 * 60, // Cache for 1 hour, as prices are EOD
    refetchOnWindowFocus: false, // Prices don't change intra-day after EOD
  });

  return {
    stockPrices: stockPrices || {},
    isLoading,
    error,
    refetchStockPrices: refetch,
  };
}
