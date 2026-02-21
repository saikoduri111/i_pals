
"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { collection, doc, onSnapshot, getDoc, getDocs, orderBy, query } from "firebase/firestore";
import { db } from "@/config/firebase";
import type { Competition, CompetitionParticipant } from "@/types";
import { FIRESTORE_COLLECTIONS } from "@/lib/constants";
import { useEffect } from "react";

async function fetchCompetition(competitionId: string): Promise<{ competition: Competition | null; participants: CompetitionParticipant[] }> {
  if (!competitionId) {
    throw new Error("Competition ID is required.");
  }

  try {
    const competitionRef = doc(db, FIRESTORE_COLLECTIONS.COMPETITIONS, competitionId);
    const participantsRef = collection(db, FIRESTORE_COLLECTIONS.COMPETITIONS, competitionId, "participants");

    const competitionSnap = await getDoc(competitionRef);
    const competitionData = competitionSnap.exists() ? { id: competitionSnap.id, ...competitionSnap.data() } as Competition : null;
    
    const participantsQuery = query(participantsRef, orderBy("joinDate", "asc"));
    const participantsSnap = await getDocs(participantsQuery);
    const participantsData = participantsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as CompetitionParticipant));

    return { competition: competitionData, participants: participantsData };
  } catch (error) {
    console.error(`Error fetching competition ${competitionId}:`, error);
    throw new Error(`Failed to fetch competition data for ID ${competitionId}.`);
  }
}

export function useCompetition(competitionId: string) {
  const queryClient = useQueryClient();
  const queryKey = ["competition", competitionId];
  
  const { data, isLoading, error } = useQuery<{ competition: Competition | null; participants: CompetitionParticipant[] }, Error>({
    queryKey,
    queryFn: () => fetchCompetition(competitionId),
    enabled: !!competitionId,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!competitionId) return;

    const competitionRef = doc(db, FIRESTORE_COLLECTIONS.COMPETITIONS, competitionId);
    const participantsRef = collection(db, FIRESTORE_COLLECTIONS.COMPETITIONS, competitionId, "participants");
    
    const unsubCompetition = onSnapshot(competitionRef, (docSnap) => {
      const competition = docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } as Competition : null;
      queryClient.setQueryData(queryKey, (oldData: any) => ({ ...(oldData || {}), competition }));
    });

    const participantsQuery = query(participantsRef, orderBy("joinDate", "asc"));
    const unsubParticipants = onSnapshot(participantsQuery, (snapshot) => {
      const participants = snapshot.docs.map(p => ({ id: p.id, ...p.data() } as CompetitionParticipant));
      queryClient.setQueryData(queryKey, (oldData: any) => ({ ...(oldData || {}), participants }));
    });

    return () => {
      unsubCompetition();
      unsubParticipants();
    };
  }, [competitionId, queryClient, queryKey]);

  return {
    competition: data?.competition || null,
    participants: data?.participants || [],
    isLoading,
    error,
  };
}
