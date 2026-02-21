
"use client";

import { collection, onSnapshot, query, orderBy, limit, getDocs } from "firebase/firestore";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useFirebase } from "@/lib/providers/FirebaseProvider";
import type { Transaction } from "@/types";
import { FIRESTORE_COLLECTIONS } from "@/lib/constants";

export function useTransactions(transactionLimit: number = 50) {
  const { user, db: firestoreDb } = useFirebase();
  const queryClient = useQueryClient();
  const queryKey = ["transactions", user?.uid, transactionLimit];

  const fetchInitialTransactions = async (): Promise<Transaction[]> => {
    if (!user) return [];
    const transactionsColRef = collection(firestoreDb, FIRESTORE_COLLECTIONS.USERS, user.uid, FIRESTORE_COLLECTIONS.TRANSACTIONS);
    const q = query(transactionsColRef, orderBy("timestamp", "desc"), limit(transactionLimit));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
  };

  const { 
    data: transactions = [], 
    isLoading, 
    error 
  } = useQuery<Transaction[], Error>({
    queryKey: queryKey,
    queryFn: fetchInitialTransactions,
    enabled: !!user,
    staleTime: 1000 * 60 * 5, // Stale after 5 minutes
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });

  useEffect(() => {
    if (!user) {
      queryClient.setQueryData(queryKey, []);
      return;
    }

    const transactionsColRef = collection(firestoreDb, FIRESTORE_COLLECTIONS.USERS, user.uid, FIRESTORE_COLLECTIONS.TRANSACTIONS);
    const q = query(transactionsColRef, orderBy("timestamp", "desc"), limit(transactionLimit));

    const unsubscribe = onSnapshot(q,
      (snapshot) => {
        const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
        queryClient.setQueryData(queryKey, items);
      },
      (err) => {
        console.error("Error fetching transactions snapshot:", err);
        // Snapshot errors are logged; useQuery's error state comes from its queryFn.
      }
    );

    return () => unsubscribe();
  }, [user, firestoreDb, transactionLimit, queryClient, queryKey]);

  return {
    transactions: transactions || [],
    isLoading,
    error,
  };
}
