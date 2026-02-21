"use client";

import type { User } from 'firebase/auth';
import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import React, { createContext, useContext } from 'react';

import { app as firebaseApp, auth as firebaseAuth, db as firebaseDb } from '@/config/firebase';
import { useAuth, type AuthState } from '@/hooks/useAuth';

interface FirebaseContextType extends AuthState {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  user: User | null; // Explicitly include user from AuthState
}

const FirebaseContext = createContext<FirebaseContextType | undefined>(undefined);

export const FirebaseProvider: React.FC<React.PropsWithChildren<{}>> = ({ children }) => {
  const authState = useAuth();

  const contextValue: FirebaseContextType = {
    app: firebaseApp,
    auth: firebaseAuth,
    db: firebaseDb,
    ...authState,
  };

  return (
    <FirebaseContext.Provider value={contextValue}>
      {children}
    </FirebaseContext.Provider>
  );
};

export const useFirebase = (): FirebaseContextType => {
  const context = useContext(FirebaseContext);
  if (context === undefined) {
    throw new Error("useFirebase must be used within a FirebaseProvider");
  }
  return context;
};
