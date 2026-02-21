
"use client";

import type { MyCompetitionDetails } from "@/hooks/useMyCompetitions";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { Award, Calendar, Users, ChevronsRight, Crown } from "lucide-react";
import Link from "next/link";

interface MyCompetitionCardProps {
  competition: MyCompetitionDetails;
  rank?: number;
}

export function MyCompetitionCard({ competition, rank }: MyCompetitionCardProps) {
  const { title, description, status, prizePool, participants, maxParticipants } = competition;

  const getStatusVariant = (): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'Active': return 'destructive';
      case 'Upcoming': return 'default';
      case 'Completed': return 'secondary';
      default: return 'outline';
    }
  };

  return (
    <Link href={`/competitions/${competition.id}`} className="flex">
      <Card className="flex flex-col shadow-md hover:shadow-lg transition-shadow duration-200 rounded-lg w-full hover:border-primary">
        <CardHeader className="p-4">
          <div className="flex justify-between items-start gap-2">
            <CardTitle className="text-lg font-semibold">{title}</CardTitle>
            <Badge variant={getStatusVariant()} className="shrink-0">{status}</Badge>
          </div>
          <CardDescription className="pt-1 line-clamp-2">{description}</CardDescription>
        </CardHeader>
        <CardContent className="p-4 flex-grow space-y-3 text-sm">
          {rank && (
            <div className="flex items-center text-foreground p-2 rounded-md bg-accent/20">
              <Crown className="h-4 w-4 mr-3 text-yellow-600" />
              <span className="font-semibold">Your Rank: {rank} / {participants.length}</span>
            </div>
          )}
          <div className="flex items-center text-foreground">
            <Award className="h-4 w-4 mr-3 text-primary" />
            <span className="font-semibold">Prize Pool: {formatCurrency(prizePool)}</span>
          </div>
          <div className="flex items-center text-muted-foreground">
            <Users className="h-4 w-4 mr-3" />
            <span>{participants.length.toLocaleString()}{maxParticipants ? ` / ${maxParticipants.toLocaleString()}` : ''} Participants</span>
          </div>
        </CardContent>
        <CardFooter className="p-4 bg-muted/30">
          <Button className="w-full" variant="secondary">
            View Details <ChevronsRight className="ml-2 h-4 w-4" />
          </Button>
        </CardFooter>
      </Card>
    </Link>
  );
}
