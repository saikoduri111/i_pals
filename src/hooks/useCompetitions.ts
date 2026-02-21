
"use client";

import { useQuery } from "@tanstack/react-query";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "@/config/firebase";
import type { Competition } from "@/types";
import { FIRESTORE_COLLECTIONS } from "@/lib/constants";

async function fetchCompetitions(): Promise<Competition[]> {
  try {
    const competitionsColRef = collection(db, FIRESTORE_COLLECTIONS.COMPETITIONS);
    const q = query(competitionsColRef, orderBy("startDate", "desc"));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      console.warn("No competitions found in the database.");
      return [];
    }

    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Competition));
  } catch (error) {
    console.error("Error fetching competitions:", error);
    throw new Error("Failed to fetch competitions from the database.");
  }
}

export function useCompetitions() {
  const { 
    data: competitions, 
    isLoading, 
    error 
  } = useQuery<Competition[], Error>({
    queryKey: ["competitions"],
    queryFn: fetchCompetitions,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });

  return {
    competitions: competitions || [],
    isLoading,
    error,
  };
}
