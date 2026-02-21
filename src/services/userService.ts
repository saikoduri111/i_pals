import { doc, setDoc, getDoc, serverTimestamp, Timestamp, updateProfile } from "firebase/firestore";
import type { User as FirebaseAuthUser } from "firebase/auth";
import { db } from "@/config/firebase";
import { FIRESTORE_COLLECTIONS, INITIAL_WALLET_BALANCE } from "@/lib/constants";
import type { UserProfile } from "@/types";

export const createUserDocument = async (
  firebaseUser: FirebaseAuthUser
): Promise<void> => {
  const userRef = doc(db, FIRESTORE_COLLECTIONS.USERS, firebaseUser.uid);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    const { email, uid, displayName } = firebaseUser;
    const createdAt = serverTimestamp() as Timestamp;

    const defaultUserData: UserProfile = {
      uid,
      email,
      displayName: displayName || email || 'New User', // Use displayName from auth object
      walletBalance: INITIAL_WALLET_BALANCE,
      createdAt,
      joinedCompetitions: [],
    };

    try {
      await setDoc(userRef, defaultUserData);
    } catch (error) {
      console.error("Error creating user document:", error);
      throw new Error("Could not create user profile.");
    }
  }
};

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  const userRef = doc(db, FIRESTORE_COLLECTIONS.USERS, uid);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    return userSnap.data() as UserProfile;
  } else {
    return null;
  }
};
