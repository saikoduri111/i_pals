
"use client";

import { useQuery } from "@tanstack/react-query";
import { doc, getDoc, collection, getDocs, query, where, documentId } from "firebase/firestore";
import { db } from "@/config/firebase";
import { useFirebase } from "@/lib/providers/FirebaseProvider";
import { FIRESTORE_COLLECTIONS } from "@/lib/constants";
import type { Competition, CompetitionParticipant, UserProfile } from "@/types";
import { getUserProfile } from "@/services/userService";

export interface MyCompetitionDetails extends Competition {
  participants: CompetitionParticipant[];
}

async function fetchMyCompetitions(userId: string): Promise<MyCompetitionDetails[]> {
  const userProfile = await getUserProfile(userId);
  const competitionIds = userProfile?.joinedCompetitions;

  if (!competitionIds || competitionIds.length === 0) {
    return [];
  }

  // Firestore 'in' queries are limited to 30 elements. 
  // If a user joins more, we need to chunk the requests.
  const chunks: string[][] = [];
  for (let i = 0; i < competitionIds.length; i += 30) {
    chunks.push(competitionIds.slice(i, i + 30));
  }

  const competitionPromises = chunks.map(chunk => {
    const competitionsRef = collection(db, FIRESTORE_COLLECTIONS.COMPETITIONS);
    const competitionsQuery = query(competitionsRef, where(documentId(), "in", chunk));
    return getDocs(competitionsQuery);
  });
  
  const competitionSnaps = await Promise.all(competitionPromises);
  const competitions = competitionSnaps.flatMap(snap => snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Competition)));

  const detailedCompetitions = await Promise.all(
    competitions.map(async (comp) => {
      const participantsRef = collection(db, FIRESTORE_COLLECTIONS.COMPETITIONS, comp.id, "participants");
      const participantsSnap = await getDocs(participantsRef);
      const participants = participantsSnap.docs.map(p => ({ id: p.id, ...p.data() } as CompetitionParticipant));
      return { ...comp, participants };
    })
  );

  // Sort competitions by their end date, showing active/upcoming ones first
  return detailedCompetitions.sort((a, b) => {
    const aEndDate = a.endDate instanceof Date ? a.endDate.getTime() : a.endDate.toMillis();
    const bEndDate = b.endDate instanceof Date ? b.endDate.getTime() : b.endDate.toMillis();
    return aEndDate - bEndDate;
  });
}


export function useMyCompetitions() {
  const { user } = useFirebase();

  const { data, isLoading, error, refetch } = useQuery<MyCompetitionDetails[], Error>({
    queryKey: ["myCompetitions", user?.uid],
    queryFn: () => fetchMyCompetitions(user!.uid),
    enabled: !!user,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: true, // Re-enable to catch score updates from other tabs
    refetchOnMount: true,
  });

  return {
    myCompetitions: data || [],
    isLoading,
    error,
    refetchMyCompetitions: refetch,
  };
}
