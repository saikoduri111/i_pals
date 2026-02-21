
"use client";

import {
  doc,
  getDoc,
  getDocs,
  collection,
  writeBatch,
  addDoc,
  Timestamp,
  arrayUnion,
  updateDoc,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import type { Firestore } from "firebase/firestore";
import type { NiftyPriceData, PortfolioItem, UserProfile, Competition, CompetitionParticipant } from "@/types";
import { FIRESTORE_COLLECTIONS } from "@/lib/constants";
import { getYYYYMMDD } from "@/lib/formatters";

/**
 * Creates a new competition document in Firestore.
 */
export const createCompetition = async (
  db: Firestore,
  user: User,
  data: Omit<Competition, 'id' | 'status' | 'participants' | 'creatorId' | 'creatorName'>
): Promise<void> => {
  if (!user) throw new Error("User must be authenticated.");

  const competitionsColRef = collection(db, FIRESTORE_COLLECTIONS.COMPETITIONS);

  const newCompetitionData: Omit<Competition, 'id'> = {
    ...data,
    startDate: Timestamp.fromDate(data.startDate),
    endDate: Timestamp.fromDate(data.endDate),
    participants: 0,
    status: 'Upcoming', 
    creatorId: user.uid,
    creatorName: user.displayName || user.email || "Anonymous",
  };
  
  await addDoc(competitionsColRef, newCompetitionData);
};


/**
 * Allows a user to join a competition. It calculates their total portfolio value
 * at the moment of joining and creates a participant record in Firestore.
 */
export const joinCompetition = async (
  db: Firestore,
  competitionId: string,
  user: User & { displayName:string | null }
): Promise<void> => {
  if (!user) throw new Error("User must be authenticated to join a competition.");

  const competitionRef = doc(db, FIRESTORE_COLLECTIONS.COMPETITIONS, competitionId);
  const participantRef = doc(db, FIRESTORE_COLLECTIONS.COMPETITIONS, competitionId, "participants", user.uid);
  
  const batch = writeBatch(db);

  const participantSnap = await getDoc(participantRef);
  if (participantSnap.exists()) {
    throw new Error("You have already joined this competition.");
  }
  
  const competitionSnap = await getDoc(competitionRef);
  if (!competitionSnap.exists()) {
    throw new Error("Competition not found.");
  }
  const competitionData = competitionSnap.data() as Competition;
  if (competitionData.status !== 'Upcoming') {
      throw new Error(`This competition is ${competitionData.status} and cannot be joined.`);
  }

  const userRef = doc(db, FIRESTORE_COLLECTIONS.USERS, user.uid);
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) throw new Error("User profile not found.");
  const userProfile = userSnap.data() as UserProfile;
  const walletBalance = userProfile.walletBalance;
  const entryFee = typeof competitionData.entryFee === 'number' && !isNaN(competitionData.entryFee) ? competitionData.entryFee : 0;
  
  if (walletBalance < entryFee) {
      throw new Error("Insufficient funds to pay the entry fee.");
  }

  const portfolioColRef = collection(db, FIRESTORE_COLLECTIONS.USERS, user.uid, FIRESTORE_COLLECTIONS.PORTFOLIOS);
  const portfolioSnap = await getDocs(portfolioColRef);
  const portfolioItems = portfolioSnap.docs.map(doc => doc.data() as PortfolioItem);
  
  let stockPrices: NiftyPriceData | null = null;
  const todayStr = getYYYYMMDD(new Date());
  let pricesDocSnap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.NIFTY_PRICES, todayStr));
  
  if (pricesDocSnap.exists()) {
      stockPrices = pricesDocSnap.data() as NiftyPriceData;
  } else {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = getYYYYMMDD(yesterday);
      pricesDocSnap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.NIFTY_PRICES, yesterdayStr));
      if (pricesDocSnap.exists()) {
          stockPrices = pricesDocSnap.data() as NiftyPriceData;
      }
  }

  if (!stockPrices) {
    throw new Error("Could not retrieve current stock prices. Please try again later.");
  }


  const stockValue = portfolioItems.reduce((acc, item) => {
    const price = stockPrices?.[item.symbol] ?? item.avgBuyPrice;
    const finalPrice = typeof price === 'number' && !isNaN(price) ? price : 0;

    const quant = item.quantity;
    const finalQuantity = typeof quant === 'number' && !isNaN(quant) ? quant : 0;
    
    return acc + (finalPrice * finalQuantity);
  }, 0);

  const finalWalletBalance = typeof walletBalance === 'number' && !isNaN(walletBalance) ? walletBalance : 0;

  const newWalletBalance = finalWalletBalance - entryFee;
  const initialPortfolioValue = newWalletBalance + stockValue;

  if (isNaN(initialPortfolioValue)) {
      throw new Error("Failed to calculate a valid portfolio value. Please try again.");
  }
  
  batch.update(userRef, { 
    walletBalance: newWalletBalance,
    joinedCompetitions: arrayUnion(competitionId)
  });
  
  batch.update(competitionRef, { participants: (competitionData.participants || 0) + 1 });

  batch.set(participantRef, {
    displayName: user.displayName || user.email || "Anonymous",
    joinPortfolioValue: initialPortfolioValue,
    currentPortfolioValue: initialPortfolioValue,
    lastUpdated: Timestamp.now(),
    joinDate: Timestamp.now(),
  });
  
  await batch.commit();
};

/**
 * Recalculates and updates a single participant's score based on the latest EOD prices.
 * This is designed to be called on-demand when a user visits a competition page.
 */
export const updateParticipantScore = async (
  db: Firestore,
  competitionId: string,
  userId: string
): Promise<void> => {
    // 1. Get latest available EOD prices
    let stockPrices: NiftyPriceData | null = null;
    let pricesDate: string | null = null;

    const todayStr = getYYYYMMDD(new Date());
    let pricesDocSnap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.NIFTY_PRICES, todayStr));
    
    if (pricesDocSnap.exists()) {
        stockPrices = pricesDocSnap.data() as NiftyPriceData;
        pricesDate = todayStr;
    } else {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = getYYYYMMDD(yesterday);
        pricesDocSnap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.NIFTY_PRICES, yesterdayStr));
        if (pricesDocSnap.exists()) {
            stockPrices = pricesDocSnap.data() as NiftyPriceData;
            pricesDate = yesterdayStr;
        }
    }
    
    if (!stockPrices || !pricesDate) {
        console.warn("Could not find recent EOD prices to update score.");
        return; // Cannot update score without prices.
    }

    // 2. Check if an update is necessary
    const participantRef = doc(db, FIRESTORE_COLLECTIONS.COMPETITIONS, competitionId, "participants", userId);
    const participantSnap = await getDoc(participantRef);
    if (!participantSnap.exists()) return; // Not a participant.

    const participantData = participantSnap.data() as CompetitionParticipant;
    const lastUpdatedDate = participantData.lastUpdated ? getYYYYMMDD(participantData.lastUpdated.toDate()) : '1970-01-01';

    // If score was already updated with today's (or yesterday's) prices, no need to run again.
    if (lastUpdatedDate >= pricesDate) {
        return;
    }

    // 3. Recalculate portfolio value
    const userRef = doc(db, FIRESTORE_COLLECTIONS.USERS, userId);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) return;
    const walletBalance = userSnap.data()?.walletBalance;

    const portfolioColRef = collection(db, FIRESTORE_COLLECTIONS.USERS, userId, FIRESTORE_COLLECTIONS.PORTFOLIOS);
    const portfolioSnap = await getDocs(portfolioColRef);
    const portfolioItems = portfolioSnap.docs.map(doc => doc.data() as PortfolioItem);

    const stockValue = portfolioItems.reduce((acc, item) => {
        const price = stockPrices?.[item.symbol] ?? item.avgBuyPrice;
        const finalPrice = typeof price === 'number' && !isNaN(price) ? price : 0;
        
        const quant = item.quantity;
        const finalQuantity = typeof quant === 'number' && !isNaN(quant) ? quant : 0;
        
        return acc + (finalPrice * finalQuantity);
    }, 0);

    const finalWalletBalance = typeof walletBalance === 'number' && !isNaN(walletBalance) ? walletBalance : 0;
    const newPortfolioValue = finalWalletBalance + stockValue;

    // Do not update with NaN
    if (isNaN(newPortfolioValue)) {
        console.error(`Calculation resulted in NaN for user ${userId}. Skipping update.`);
        return;
    }

    // 4. Update the participant document in Firestore
    await updateDoc(participantRef, {
        currentPortfolioValue: newPortfolioValue,
        lastUpdated: Timestamp.now()
    });
};
