
"use client";

import type { DailyAnalysisReport, NiftyPriceData } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AuditedStockItem } from "./AuditedStockItem";
import { format, parseISO } from 'date-fns'; // Use parseISO for string dates

interface DailyReportCardProps {
  report: DailyAnalysisReport;
  currentStockPrices: NiftyPriceData;
}

export function DailyReportCard({ report, currentStockPrices }: DailyReportCardProps) {
  if (!report || !report.stocks || report.stocks.length === 0) {
    return null; 
  }

  // report.date is YYYY-MM-DD string, parseISO can handle this
  const reportDateObj = parseISO(report.date);


  return (
    <Card className="shadow-lg rounded-xl">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-semibold">
          Top {report.stocks.length} Hot Stocks Analysis for: {format(reportDateObj, "PPP")}
        </CardTitle>
        <CardDescription>Analysis performed on {format(reportDateObj, "MMMM do, yyyy")}. P/L calculated against current market prices.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {report.stocks.map((stock) => (
          <AuditedStockItem 
            key={stock.id || stock.symbol} 
            stock={stock} 
            currentPrice={currentStockPrices[stock.symbol]} 
          />
        ))}
      </CardContent>
    </Card>
  );
}
