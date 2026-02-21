
import type { Timestamp } from "firebase/firestore";

export interface Stock {
  symbol: string;
  name: string;
  price?: number;
}

export interface NiftyPriceData {
  [symbol: string]: number;
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string;
  walletBalance: number;
  createdAt: Timestamp;
  joinedCompetitions?: string[];
}

export interface PortfolioItem {
  id: string; // symbol
  symbol: string;
  name: string;
  quantity: number;
  avgBuyPrice: number;
}

export interface Transaction {
  id: string;
  type: "BUY" | "SELL";
  symbol: string;
  name: string;
  quantity: number;
  price: number;
  totalAmount: number;
  timestamp: Timestamp;
  profitOrLoss?: number;
}

// Types for structured news items from yfinance
interface NewsProvider {
  displayName: string;
}

interface NewsClickThroughUrl {
  url: string;
}

export interface NewsContent {
  title: string;
  pubDate: string; // ISO String e.g., '2025-01-22T11:00:37Z'
  provider: NewsProvider;
  clickThroughUrl?: NewsClickThroughUrl;
  summary?: string; 
}

export interface StockNewsItem {
  id: string; // Unique ID for the news item
  content: NewsContent;
}


export interface AnalyzedStock {
  id: string; // Typically the stock symbol
  symbol: string;
  name: string;
  priceAtAnalysis?: number; // Price of the stock when the analysis was done
  growthChanceNoNews: number;
  reasoningNoNews: string;
  growthChanceWithNews: number;
  reasoningWithNews: string;
  newsItems?: StockNewsItem[]; 
}

export interface DailyAnalysisReport {
  date: string; // YYYY-MM-DD
  stocks: AnalyzedStock[]; // Top N stocks for that day
}

export interface Competition {
  id: string;
  title: string;
  description: string;
  startDate: Timestamp | Date; // Allow Date for forms, convert to Timestamp for Firestore
  endDate: Timestamp | Date; // Allow Date for forms, convert to Timestamp for Firestore
  status: 'Upcoming' | 'Active' | 'Completed';
  prizePool: number;
  entryFee: number;
  participants: number;
  maxParticipants?: number;
  creatorId: string;
  creatorName: string;
}

export interface CompetitionParticipant {
  id: string; // This will be the userId
  displayName: string;
  joinPortfolioValue: number; // Renamed for clarity
  currentPortfolioValue: number; // For live ranking
  lastUpdated: Timestamp; // To check when the score was last calculated
  joinDate: Timestamp;
}

export interface ButterflyEffectSignal {
  Ticker: string;
  Company: string;
  Last_Date: string;
  Signal: "BUY" | "SELL" | "HOLD";
  Confidence: number;
  Noob_Summary: string;
  Top_Headline: string;
  Justification: string;
  Combined_Score: number;
}

export interface ButterflyEffectData {
  date: string; // YYYY-MM-DD
  signals: ButterflyEffectSignal[];
}
