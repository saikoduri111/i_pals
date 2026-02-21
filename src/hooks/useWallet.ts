
"use client";

import { doc, onSnapshot, getDoc } from "firebase/firestore"; // Static import for getDoc
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { db as firestoreDb } from "@/config/firebase"; // Use imported db directly
import { useFirebase } from "@/lib/providers/FirebaseProvider";
import type { UserProfile } from "@/types";
import { FIRESTORE_COLLECTIONS, INITIAL_WALLET_BALANCE } from "@/lib/constants";

export function useWallet() {
  const { user } = useFirebase(); // db is now directly imported as firestoreDb
  const queryClient = useQueryClient();
  const queryKey = ["walletBalance", user?.uid];

  const fetchWalletData = async (): Promise<number | null> => {
    if (!user) return null;
    const userDocRef = doc(firestoreDb, FIRESTORE_COLLECTIONS.USERS, user.uid);
    const userSnap = await getDoc(userDocRef); // Use static getDoc
    if (userSnap.exists()) {
      const balance = (userSnap.data() as UserProfile).walletBalance;
      return balance === undefined ? INITIAL_WALLET_BALANCE : balance;
    }
    // If user document doesn't exist yet (e.g. during signup process),
    // return initial balance as a sensible default.
    // createUserDocument service will establish the actual balance.
    return INITIAL_WALLET_BALANCE; 
  };
  
  const { 
    data: walletBalance, 
    isLoading, 
    error 
  } = useQuery<number | null, Error>({
    queryKey: queryKey,
    queryFn: fetchWalletData,
    enabled: !!user,
    staleTime: 1000 * 60 * 5, // Stale after 5 minutes
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });

  useEffect(() => {
    if (!user) {
      // Ensure a defined state for walletBalance when logged out or user is null
      queryClient.setQueryData(queryKey, 0); 
      return;
    }

    const userDocRef = doc(firestoreDb, FIRESTORE_COLLECTIONS.USERS, user.uid);
    const unsubscribe = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const newBalance = (docSnap.data() as UserProfile).walletBalance;
        queryClient.setQueryData(queryKey, newBalance === undefined ? INITIAL_WALLET_BALANCE : newBalance);
      } else {
        // If doc doesn't exist after initial check, could be post-signup before doc creation.
        // fetchWalletData handles this initial default. Snapshot can update to initial if needed.
        queryClient.setQueryData(queryKey, INITIAL_WALLET_BALANCE);
      }
    }, (err) => {
      console.error("Error fetching wallet snapshot:", err);
      // Snapshot errors logged. queryFn handles query error state.
    });

    return () => unsubscribe();
  }, [user, queryClient, queryKey]); // firestoreDb removed as it's stable

  return {
    walletBalance: walletBalance ?? 0, // Default to 0 if walletBalance is null or undefined
    isLoading,
    error,
  };
}
