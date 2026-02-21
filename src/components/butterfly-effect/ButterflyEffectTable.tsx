
"use client";

import React, { useState } from 'react';
import { useButterflyEffectData } from '@/hooks/useButterflyEffectData';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Info, Frown, Wind, CalendarIcon } from 'lucide-react';
import type { ButterflyEffectSignal } from '@/types';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import { cn } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';


export function ButterflyEffectTable() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const formattedSelectedDate = selectedDate ? format(selectedDate, "yyyy-MM-dd") : null;

  const { signals, isLoading, error } = useButterflyEffectData(formattedSelectedDate);

  const getSignalVariant = (signal: string): "default" | "destructive" | "secondary" => {
    if (signal === 'BUY') return 'default'; // Primary color (blue) for BUY
    if (signal === 'SELL') return 'destructive'; // Destructive color (red) for SELL
    return 'secondary'; // Muted color for HOLD
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence > 75) return 'text-accent-foreground';
    if (confidence > 50) return 'text-yellow-600';
    return 'text-muted-foreground';
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="space-y-4 mt-6">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <Alert variant="destructive" className="mt-6">
          <Frown className="h-4 w-4" />
          <AlertTitle>Error Loading Data</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      );
    }

    if (signals.length === 0) {
      return (
        <Alert className="mt-6">
          <Wind className="h-4 w-4" />
          <AlertTitle>No Analysis Data Found</AlertTitle>
          <AlertDescription>
            The Butter Fly Effect analysis for {selectedDate ? format(selectedDate, 'PPP') : 'the selected date'} is not available. Please select another date.
          </AlertDescription>
        </Alert>
      );
    }

    return (
        <Card className="shadow-lg mt-6 overflow-hidden">
        <CardHeader>
          <CardTitle>Daily Signals for {selectedDate ? format(selectedDate, 'PPP') : ''}</CardTitle>
          {signals.length > 0 && (
            <CardDescription>
                Displaying {signals.length} signals generated on {signals[0]?.Last_Date}.
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <TooltipProvider>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[150px]">Ticker</TableHead>
                    <TableHead>Signal</TableHead>
                    <TableHead className="text-right">Confidence</TableHead>
                    <TableHead className="min-w-[250px]">Summary</TableHead>
                    <TableHead className="min-w-[300px]">Top Headline</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {signals.map((item: ButterflyEffectSignal) => (
                    <TableRow key={item.Ticker}>
                      <TableCell className="font-medium">
                        <p>{item.Ticker.replace('.NS', '')}</p>
                        <p className="text-xs text-muted-foreground whitespace-normal">{item.Company}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getSignalVariant(item.Signal)}>{item.Signal}</Badge>
                      </TableCell>
                      <TableCell className={`text-right font-semibold ${getConfidenceColor(item.Confidence)}`}>
                        {item.Confidence.toFixed(1)}%
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <p className="whitespace-normal">{item.Noob_Summary}</p>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-4 w-4 text-muted-foreground cursor-help shrink-0" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-md" side="top" align="start">
                              <p className="whitespace-pre-wrap font-mono text-xs">{item.Justification}</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground whitespace-normal">{item.Top_Headline || 'N/A'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TooltipProvider>
        </CardContent>
      </Card>
    );
  };

  return (
    <div>
       <div className="flex flex-col sm:flex-row justify-between items-center gap-4 p-4 border rounded-lg shadow-sm bg-card">
          <h3 className="text-lg font-semibold text-foreground">Select Analysis Date</h3>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-full sm:w-[280px] justify-start text-left font-normal",
                  !selectedDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {selectedDate ? format(selectedDate, "PPP") : <span>Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                initialFocus
                disabled={(date) => date > new Date() || date < new Date("2020-01-01")}
              />
            </PopoverContent>
          </Popover>
      </div>
      {renderContent()}
    </div>
  );
}
