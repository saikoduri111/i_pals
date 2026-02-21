
"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CompetitionCard } from "./CompetitionCard";
import type { Competition } from "@/types";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { Trophy, Frown, UserCheck } from "lucide-react";
import { useCompetitions } from "@/hooks/useCompetitions";
import { Skeleton } from "../ui/skeleton";
import { useFirebase } from "@/lib/providers/FirebaseProvider";
import { useMyCompetitions } from "@/hooks/useMyCompetitions";
import { MyCompetitionCard } from "./MyCompetitionCard";
import { useRouter } from "next/navigation";


export function CompetitionList() {
  const { competitions, isLoading, error } = useCompetitions();
  const { user } = useFirebase();
  const { myCompetitions, isLoading: isLoadingMy, error: myError } = useMyCompetitions();
  const router = useRouter();


  const upcomingCompetitions = competitions.filter(c => c.status === 'Upcoming');
  const completedCompetitions = competitions.filter(c => c.status === 'Completed');
  const allActiveCompetitions = competitions.filter(c => c.status === 'Active');
  
  const statusOrder: { [key in Competition['status']]: number } = { 'Active': 1, 'Upcoming': 2, 'Completed': 3 };
  const myJoinedCompetitions = myCompetitions
    .filter(c => c.status === 'Active' || c.status === 'Upcoming')
    .sort((a, b) => (statusOrder[a.status] || 99) - (statusOrder[b.status] || 99));


  const combinedIsLoading = isLoading || (user && isLoadingMy);
  const combinedError = error || (user && myError);

  if (combinedIsLoading) {
    return (
       <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mt-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-72 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (combinedError) {
    return (
      <div className="mt-6">
        <Alert variant="destructive">
          <Frown className="h-4 w-4" />
          <AlertTitle>Failed to Load Competitions</AlertTitle>
          <AlertDescription>
            {error?.message || myError?.message || "There was an error fetching competition data. Please try again later."}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const renderMyJoinedGrid = () => {
    if (myJoinedCompetitions.length === 0) {
      return (
        <div className="mt-6">
          <Alert>
            <UserCheck className="h-4 w-4" />
            <AlertTitle>No Competitions Joined</AlertTitle>
            <AlertDescription>
              You haven't joined any upcoming or active competitions yet. Explore the "Upcoming" tab to join one!
            </AlertDescription>
          </Alert>
        </div>
      );
    }
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mt-6">
        {myJoinedCompetitions.map(comp => {
          const sortedParticipants = [...comp.participants].sort((a, b) => b.currentPortfolioValue - a.currentPortfolioValue);
          const userRank = sortedParticipants.findIndex(p => p.id === user?.uid) + 1;
          return (
            <MyCompetitionCard 
              key={comp.id} 
              competition={comp} 
              rank={userRank > 0 ? userRank : undefined} 
            />
          );
        })}
      </div>
    );
  };
  
  const renderCompetitionGrid = (competitionsToRender: Competition[], type: string) => {
    if (competitionsToRender.length === 0) {
      return (
        <div className="mt-6">
          <Alert>
            <Trophy className="h-4 w-4" />
            <AlertTitle>No {type} Competitions</AlertTitle>
            <AlertDescription>
              There are currently no {type.toLowerCase()} competitions available. Check back soon!
            </AlertDescription>
          </Alert>
        </div>
      );
    }
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mt-6">
        {competitionsToRender.map(comp => (
          <CompetitionCard key={comp.id} competition={comp} />
        ))}
      </div>
    );
  };

  return (
    <Tabs defaultValue={user ? "my-competitions" : "upcoming"} className="w-full">
      <TabsList className={`grid w-full ${user ? 'grid-cols-3' : 'grid-cols-3'}`}>
        {user && <TabsTrigger value="my-competitions">My Competitions</TabsTrigger>}
        <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
        <TabsTrigger value="completed">Completed</TabsTrigger>
         {!user && <TabsTrigger value="active">Active</TabsTrigger>}
      </TabsList>
      {user && (
         <TabsContent value="my-competitions">
          {renderMyJoinedGrid()}
        </TabsContent>
      )}
      <TabsContent value="upcoming">
        {renderCompetitionGrid(upcomingCompetitions, 'Upcoming')}
      </TabsContent>
      <TabsContent value="completed">
        {renderCompetitionGrid(completedCompetitions, 'Completed')}
      </TabsContent>
       {!user && (
        <TabsContent value="active">
          {renderCompetitionGrid(allActiveCompetitions, 'Active')}
        </TabsContent>
      )}
    </Tabs>
  );
}
