
"use client";

import type { Competition } from "@/types";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { Award, Calendar, Users, ChevronsRight } from "lucide-react";
import Link from "next/link";

interface CompetitionCardProps {
  competition: Competition;
}

export function CompetitionCard({ competition }: CompetitionCardProps) {
  const { title, description, status, prizePool, entryFee, startDate, endDate, participants, maxParticipants } = competition;

  const getStatusVariant = (): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'Active': return 'destructive'; // Accent red for active
      case 'Upcoming': return 'default'; // Primary blue
      case 'Completed': return 'secondary'; // Muted gray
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
          <div className="flex items-center text-foreground">
            <Award className="h-4 w-4 mr-3 text-primary" />
            <span className="font-semibold">Prize Pool: {formatCurrency(prizePool)}</span>
          </div>
          <div className="flex items-center text-muted-foreground">
            <Calendar className="h-4 w-4 mr-3" />
            <span>{formatDate(startDate, { month: 'short', day: 'numeric' })} - {formatDate(endDate, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
          </div>
          <div className="flex items-center text-muted-foreground">
            <Users className="h-4 w-4 mr-3" />
            <span>{participants.toLocaleString()}{maxParticipants ? ` / ${maxParticipants.toLocaleString()}` : ''} Participants</span>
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
