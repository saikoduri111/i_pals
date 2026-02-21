
"use client";

import type { CompetitionParticipant } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Crown, Medal, Trophy } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/formatters";
import Image from "next/image";

interface LeaderboardProps {
  participants: CompetitionParticipant[];
}

export function Leaderboard({ participants }: LeaderboardProps) {

  // Sort participants by their current portfolio value for live ranking.
  const sortedParticipants = [...participants].sort((a, b) => b.currentPortfolioValue - a.currentPortfolioValue);

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="h-5 w-5 text-yellow-500" />;
    if (rank === 2) return <Medal className="h-5 w-5 text-slate-400" />;
    if (rank === 3) return <Trophy className="h-5 w-5 text-amber-700" />;
    return <span className="font-semibold text-muted-foreground">{rank}</span>;
  };
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Leaderboard</CardTitle>
      </CardHeader>
      <CardContent>
        {sortedParticipants.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">Rank</TableHead>
                <TableHead>Player</TableHead>
                <TableHead className="text-right">Portfolio Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedParticipants.map((p, index) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center justify-center h-full w-full">
                      {getRankIcon(index + 1)}
                    </div>
                  </TableCell>
                  <TableCell>
                     <div className="flex items-center gap-2">
                        <Image
                            src={`https://placehold.co/32x32.png?text=${p.displayName.charAt(0).toUpperCase()}`}
                            alt={p.displayName}
                            width={24}
                            height={24}
                            className="rounded-full"
                            data-ai-hint="person avatar"
                        />
                        <span className="font-medium truncate">{p.displayName}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {formatCurrency(p.currentPortfolioValue)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
            <div className="text-center py-6 text-muted-foreground">
                <p>No participants yet.</p>
                <p className="text-xs">Be the first to join!</p>
            </div>
        )}
      </CardContent>
    </Card>
  );
}
