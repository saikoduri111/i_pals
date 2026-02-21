
"use client";

import { doc, getDoc } from "firebase/firestore";
import { useQuery } from "@tanstack/react-query";

import { db } from "@/config/firebase";
import { getYYYYMMDD } from "@/lib/formatters";
import type { ButterflyEffectData, ButterflyEffectSignal } from "@/types";
import { FIRESTORE_COLLECTIONS } from "@/lib/constants";

async function fetchButterflyEffectDataForDate(dateStr: string | null): Promise<ButterflyEffectSignal[]> {
  if (!dateStr) {
    return [];
  }
  
  const docRef = doc(db, FIRESTORE_COLLECTIONS.BUTTERFLY_EFFECT, dateStr);
  
  try {
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data() as ButterflyEffectData;
      if (Array.isArray(data.signals)) {
        return data.signals;
      }
      return [];
    } else {
      console.warn(`No Butter Fly Effect data found for date: ${dateStr}`);
      return [];
    }
  } catch (error) {
    console.error(`Error fetching Butter Fly Effect data for ${dateStr}:`, error);
    throw new Error(`Failed to fetch Butter Fly Effect data for ${dateStr}.`);
  }
}

export function useButterflyEffectData(selectedDate: string | null) {
  const { 
    data: signals, 
    isLoading, 
    error, 
    refetch 
  } = useQuery<ButterflyEffectSignal[], Error>({
    queryKey: ["butterflyEffectData", selectedDate], 
    queryFn: () => fetchButterflyEffectDataForDate(selectedDate),
    enabled: !!selectedDate, // Only run the query if a date is selected
    staleTime: 1000 * 60 * 60, // 1 hour
    refetchOnWindowFocus: false, 
  });

  return {
    signals: signals || [],
    isLoading,
    error,
    refetch,
  };
}
