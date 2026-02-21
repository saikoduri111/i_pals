
"use client";

import { collection, onSnapshot, query, orderBy, getDocs } from "firebase/firestore";
import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useFirebase } from "@/lib/providers/FirebaseProvider";
import type { PortfolioItem } from "@/types";
import { FIRESTORE_COLLECTIONS } from "@/lib/constants";

export function usePortfolio() {
  const { user, db: firestoreDb } = useFirebase();
  const queryClient = useQueryClient();
  const queryKey = ["portfolio", user?.uid];

  const fetchInitialPortfolio = async (): Promise<PortfolioItem[]> => {
    if (!user) return [];
    const portfolioColRef = collection(firestoreDb, FIRESTORE_COLLECTIONS.USERS, user.uid, FIRESTORE_COLLECTIONS.PORTFOLIOS);
    const q = query(portfolioColRef, orderBy("symbol"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PortfolioItem));
  };
  
  const { 
    data: portfolio = [], // Default to empty array
    isLoading, 
    error 
  } = useQuery<PortfolioItem[], Error>({
    queryKey: queryKey,
    queryFn: fetchInitialPortfolio,
    enabled: !!user,
    staleTime: 1000 * 60 * 5, // Stale after 5 minutes, snapshots will keep it fresh
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });

  useEffect(() => {
    if (!user) {
      queryClient.setQueryData(queryKey, []); 
      return;
    }

    const portfolioColRef = collection(firestoreDb, FIRESTORE_COLLECTIONS.USERS, user.uid, FIRESTORE_COLLECTIONS.PORTFOLIOS);
    const q = query(portfolioColRef, orderBy("symbol"));

    const unsubscribe = onSnapshot(q, 
      (snapshot) => {
        const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PortfolioItem));
        queryClient.setQueryData(queryKey, items);
      },
      (err) => {
        console.error("Error fetching portfolio snapshot:", err);
        // Consider how to propagate snapshot errors to useQuery if needed,
        // e.g., by invalidating and letting queryFn handle it, or a separate error state.
        // For now, queryFn's error handling is primary.
      }
    );

    return () => unsubscribe();
  }, [user, firestoreDb, queryClient, queryKey]);

  const totalInvestedValue = useMemo(() => {
    return (portfolio || []).reduce((acc, item) => acc + item.avgBuyPrice * item.quantity, 0);
  }, [portfolio]);

  return {
    portfolio: portfolio || [],
    isLoading,
    error,
    totalInvestedValue,
  };
}
