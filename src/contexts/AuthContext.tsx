import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import {
  deleteUser,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { firebaseAuth, isFirebaseConfigured } from "../firebase";
import type { Role } from "../types";

const VALID_ROLES = new Set<Role>(["member", "provider", "professional", "admin"]);

function readRoleFromClaims(claims: Record<string, unknown>): Role {
  if (claims.admin === true || claims.role === "admin") return "admin";
  if (typeof claims.role === "string" && VALID_ROLES.has(claims.role as Role)) {
    return claims.role as Role;
  }
  return "member";
}

interface AuthContextValue {
  user: User | null;
  role: Role;
  ready: boolean;
  configured: boolean;
  statusError: string;
  setStatusError: (message: string) => void;
  refreshRole: () => Promise<Role>;
  signInWithGoogle: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
  deleteCurrentAccount: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role>("member");
  const [ready, setReady] = useState(!isFirebaseConfigured);
  const [statusError, setStatusError] = useState("");

  const resolveRole = useCallback(async (currentUser: User | null): Promise<Role> => {
    if (!currentUser) {
      setRole("member");
      return "member";
    }
    try {
      const tokenResult = await currentUser.getIdTokenResult();
      const nextRole = readRoleFromClaims(tokenResult.claims as Record<string, unknown>);
      setRole(nextRole);
      return nextRole;
    } catch {
      setRole("member");
      return "member";
    }
  }, []);

  useEffect(() => {
    if (!firebaseAuth) return;
    const unsubscribe = onAuthStateChanged(
      firebaseAuth,
      (nextUser) => {
        setUser(nextUser);
        setStatusError("");
        void resolveRole(nextUser).finally(() => setReady(true));
      },
      (error) => {
        setStatusError(`Could not restore the sign-in session: ${error.message}`);
        setReady(true);
      },
    );

    void getRedirectResult(firebaseAuth).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : "The Google sign-in redirect could not be completed.";
      setStatusError(`Google sign-in failed: ${message}`);
      setReady(true);
    });

    return unsubscribe;
  }, [resolveRole]);

  const signInWithGoogle = useCallback(async () => {
    if (!firebaseAuth) throw new Error("Firebase Authentication is not configured.");
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(firebaseAuth, provider);
    } catch (error: unknown) {
      const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
      if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
        await signInWithRedirect(firebaseAuth, provider);
        return;
      }
      throw error;
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    if (!firebaseAuth) throw new Error("Firebase Authentication is not configured.");
    await sendPasswordResetEmail(firebaseAuth, email.trim());
  }, []);

  const sendVerificationEmail = useCallback(async () => {
    if (!firebaseAuth?.currentUser) throw new Error("Sign in first to verify your email.");
    await sendEmailVerification(firebaseAuth.currentUser);
  }, []);

  const deleteCurrentAccount = useCallback(async () => {
    if (!firebaseAuth?.currentUser) throw new Error("No active signed-in user.");
    await deleteUser(firebaseAuth.currentUser);
    setUser(null);
    setRole("member");
  }, []);

  const signOut = useCallback(async () => {
    if (!firebaseAuth) return;
    await firebaseSignOut(firebaseAuth);
    setUser(null);
    setRole("member");
  }, []);

  const refreshRole = useCallback(async () => resolveRole(user), [resolveRole, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        ready,
        configured: isFirebaseConfigured,
        statusError,
        setStatusError,
        refreshRole,
        signInWithGoogle,
        sendPasswordReset,
        sendVerificationEmail,
        deleteCurrentAccount,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
