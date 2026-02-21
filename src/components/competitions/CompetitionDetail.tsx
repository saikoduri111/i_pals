
"use client";

import { useCompetition } from "@/hooks/useCompetition";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { Award, Calendar, Frown, Info, Loader2, Trophy, Users } from "lucide-react";
import { PageTitle } from "@/components/common/PageTitle";
import { useFirebase } from "@/lib/providers/FirebaseProvider";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { joinCompetition as joinCompetitionService, updateParticipantScore } from "@/services/competitionService";
import { Leaderboard } from "./Leaderboard";
import { useQueryClient } from "@tanstack/react-query";

interface CompetitionDetailProps {
  competitionId: string;
}

export function CompetitionDetail({ competitionId }: CompetitionDetailProps) {
  const { user, db } = useFirebase();
  const { competition, participants, isLoading, error } = useCompetition(competitionId);
  const [isJoining, setIsJoining] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Effect to update the user's score on-demand when they view the competition.
  useEffect(() => {
    if (user && db && competitionId && competition?.status === 'Active') {
      // Run this silently in the background.
      updateParticipantScore(db, competitionId, user.uid)
        .catch(err => console.error("Failed to update participant score:", err));
    }
  }, [user, db, competitionId, competition?.status]);


  const hasJoined = user ? participants.some(p => p.id === user.uid) : false;
  
  const canJoin = competition?.status === 'Upcoming' && !hasJoined;

  const handleJoinCompetition = async () => {
    if (!user || !db || !competition) return;
    
    setIsJoining(true);
    try {
      await joinCompetitionService(db, competition.id, user);
      toast({
        title: "Successfully Joined!",
        description: `You have entered the ${competition.title}. Good luck!`,
      });
      // Invalidate queries to refetch data and show the user in the participant list
      queryClient.invalidateQueries({ queryKey: ["competition", competitionId] });
      queryClient.invalidateQueries({ queryKey: ["myCompetitions", user?.uid] });
    } catch (e: any) {
      toast({
        variant: "destructive",
        title: "Failed to Join",
        description: e.message || "An unexpected error occurred.",
      });
    } finally {
      setIsJoining(false);
    }
  };

  const getStatusVariant = (status?: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'Active': return 'destructive';
      case 'Upcoming': return 'default';
      case 'Completed': return 'secondary';
      default: return 'outline';
    }
  };
  
  if (isLoading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <Frown className="h-4 w-4" />
        <AlertTitle>Error Loading Competition</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  }

  if (!competition) {
    return (
       <Alert>
        <Trophy className="h-4 w-4" />
        <AlertTitle>Competition Not Found</AlertTitle>
        <AlertDescription>The competition you are looking for does not exist or may have been removed.</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-8">
      <PageTitle title={competition.title} icon={Trophy} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Competition Details</CardTitle>
              <CardDescription>{competition.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-md">
                <span className="font-medium">Status</span>
                <Badge variant={getStatusVariant(competition.status)}>{competition.status}</Badge>
              </div>
              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-md">
                <span className="font-medium">Prize Pool</span>
                <span className="font-semibold text-primary">{formatCurrency(competition.prizePool)}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-md">
                <span className="font-medium">Duration</span>
                <span className="font-semibold">{formatDate(competition.startDate, {month: 'short', day: 'numeric'})} - {formatDate(competition.endDate, {month: 'short', day: 'numeric', year: 'numeric' })}</span>
              </div>
               <div className="flex items-center justify-between p-3 bg-muted/50 rounded-md">
                <span className="font-medium">Participants</span>
                <span className="font-semibold">{participants.length}{competition.maxParticipants ? ` / ${competition.maxParticipants}` : ''}</span>
              </div>
            </CardContent>
          </Card>

           <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>How Rankings Work</AlertTitle>
            <AlertDescription>
              Leaderboard rankings are based on each participant's total portfolio value, updated with the latest end-of-day stock prices. Your score is updated automatically when you visit an active competition.
            </AlertDescription>
          </Alert>

        </div>
        <div className="lg:col-span-1 space-y-6">
           <Card className="bg-card/80">
            <CardHeader>
                <CardTitle>Join the Challenge</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                    {competition.status === 'Upcoming' && 'This competition is starting soon. Join now to get ready!'}
                    {competition.status === 'Active' && 'This competition is currently active. New entries are closed.'}
                    {competition.status === 'Completed' && 'This competition has ended. Check out the final results.'}
                </p>
                <Button onClick={handleJoinCompetition} className="w-full" disabled={!canJoin || isJoining}>
                    {isJoining && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isJoining ? 'Joining...' : (hasJoined ? 'Already Joined' : 'Join Competition')}
                </Button>
            </CardContent>
           </Card>

           <Leaderboard participants={participants} />
        </div>
      </div>
    </div>
  );
}
