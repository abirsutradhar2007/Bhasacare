import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { firebaseAuth, missingFirebaseVariables } from "../config/firebase.js";
import { ApiError, apiRequest } from "../services/api.js";
import { AuthContext } from "./AuthContextValue.js";
function firebaseMessage(error) {
  const messages = {
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/weak-password": "Choose a password with at least 6 characters.",
    "auth/too-many-requests": "Too many attempts. Please wait and try again.",
    "auth/network-request-failed": "Could not reach Firebase. Check your connection.",
  };

  return messages[error?.code] || "Authentication could not be completed. Please try again.";
}

function profileFromResponse(response) {
  if (
    !response?.success ||
    !response.user ||
    typeof response.user.publicId !== "string"
  ) {
    throw new Error("The server returned an invalid profile response.");
  }

  return response.user;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => ({
    firebaseUser: null,
    profile: null,
    loading: Boolean(firebaseAuth),
    error: firebaseAuth
      ? ""
      : `Firebase configuration is missing: ${missingFirebaseVariables.join(", ")}`,
    profileMissing: false,
  }));
  const registrationInProgress = useRef(false);
  const authEventVersion = useRef(0);

  const readProfile = useCallback(async (user) => {
    const token = await user.getIdToken();
    return profileFromResponse(
      await apiRequest("/api/auth/me", { token }),
    );
  }, []);

  const saveProfile = useCallback(async (user, profileFields) => {
    const token = await user.getIdToken();
    let profile;
    try {
      const response = await apiRequest("/api/auth/profile", {
        method: "POST",
        token,
        body: profileFields,
      });
      profile = profileFromResponse(response);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 409) {
        throw error;
      }

      profile = await readProfile(user);
    }

    setSession({
      firebaseUser: user,
      profile,
      loading: false,
      error: "",
      profileMissing: false,
    });
    return profile;
  }, [readProfile]);

  useEffect(() => {
    if (!firebaseAuth) {
      return undefined;
    }

    let active = true;
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      const eventVersion = ++authEventVersion.current;

      if (!firebaseUser) {
        setSession((current) => ({
          firebaseUser: null,
          profile: null,
          loading: false,
          error: current.error,
          profileMissing: false,
        }));
        return;
      }

      if (registrationInProgress.current) {
        setSession((current) => ({
          ...current,
          firebaseUser,
          loading: false,
        }));
        return;
      }

      setSession((current) => ({
        ...current,
        firebaseUser,
        loading: true,
        error: "",
      }));

      try {
        const profile = await readProfile(firebaseUser);
        if (active && eventVersion === authEventVersion.current) {
          setSession({
            firebaseUser,
            profile,
            loading: false,
            error: "",
            profileMissing: false,
          });
        }
      } catch (error) {
        if (!active || eventVersion !== authEventVersion.current) {
          return;
        }

        if (error instanceof ApiError && error.status === 401) {
          await signOut(firebaseAuth);
          setSession({
            firebaseUser: null,
            profile: null,
            loading: false,
            error: "Your session expired. Please sign in again.",
            profileMissing: false,
          });
          return;
        }

        setSession({
          firebaseUser,
          profile: null,
          loading: false,
          error: error.message,
          profileMissing: error instanceof ApiError && error.status === 404,
        });
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [readProfile]);

  const register = useCallback(async ({ email, password, name, role, preferredLanguage }) => {
    if (!firebaseAuth) {
      throw new Error(`Firebase configuration is missing: ${missingFirebaseVariables.join(", ")}`);
    }

    registrationInProgress.current = true;
    let credential;
    try {
      await setPersistence(firebaseAuth, browserLocalPersistence);
      credential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
      setSession({
        firebaseUser: credential.user,
        profile: null,
        loading: false,
        error: "",
        profileMissing: false,
      });

      try {
        return await saveProfile(credential.user, { name, role, preferredLanguage });
      } catch {
        const registrationError = new Error(
          "Your login account was created, but profile setup could not finish. Retry profile setup.",
        );
        registrationError.profilePending = true;
        throw registrationError;
      }
    } catch (error) {
      if (error.profilePending) {
        throw error;
      }
      throw new Error(firebaseMessage(error));
    } finally {
      registrationInProgress.current = false;
    }
  }, [saveProfile]);

  const completeProfile = useCallback(async (profileFields) => {
    if (!firebaseAuth?.currentUser) {
      throw new Error("Sign in to complete your profile.");
    }
    return saveProfile(firebaseAuth.currentUser, profileFields);
  }, [saveProfile]);

  const login = useCallback(async ({ email, password }) => {
    if (!firebaseAuth) {
      throw new Error(`Firebase configuration is missing: ${missingFirebaseVariables.join(", ")}`);
    }

    try {
      await setPersistence(firebaseAuth, browserLocalPersistence);
      const credential = await signInWithEmailAndPassword(firebaseAuth, email, password);
      setSession({
        firebaseUser: credential.user,
        profile: null,
        loading: true,
        error: "",
        profileMissing: false,
      });
      const profile = await readProfile(credential.user);
      setSession({
        firebaseUser: credential.user,
        profile,
        loading: false,
        error: "",
        profileMissing: false,
      });
      return profile;
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        setSession((current) => ({
          ...current,
          firebaseUser: firebaseAuth.currentUser,
          profile: null,
          loading: false,
          error: "This account does not have a BhasaCare profile. Complete registration first.",
          profileMissing: true,
        }));
        throw new Error("This account does not have a BhasaCare profile. Complete registration first.");
      }
      if (error instanceof ApiError && error.status === 401) {
        await signOut(firebaseAuth);
        throw new Error("Your session could not be verified. Please sign in again.");
      }
      throw new Error(error instanceof ApiError ? error.message : firebaseMessage(error));
    }
  }, [readProfile]);

  const refreshProfile = useCallback(async () => {
    if (!firebaseAuth?.currentUser) {
      return null;
    }

    setSession((current) => ({ ...current, loading: true, error: "" }));
    try {
      const profile = await readProfile(firebaseAuth.currentUser);
      setSession({
        firebaseUser: firebaseAuth.currentUser,
        profile,
        loading: false,
        error: "",
        profileMissing: false,
      });
      return profile;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await signOut(firebaseAuth);
        setSession({
          firebaseUser: null,
          profile: null,
          loading: false,
          error: "Your session expired. Please sign in again.",
          profileMissing: false,
        });
        return null;
      }

      setSession((current) => ({
        ...current,
        loading: false,
        error: error.message,
        profileMissing: error instanceof ApiError && error.status === 404,
      }));
      return null;
    }
  }, [readProfile]);

  const logout = useCallback(async () => {
    if (firebaseAuth) {
      await signOut(firebaseAuth);
    }
    setSession({
      firebaseUser: null,
      profile: null,
      loading: false,
      error: "",
      profileMissing: false,
    });
  }, []);

  const value = useMemo(() => ({
    ...session,
    register,
    completeProfile,
    login,
    logout,
    refreshProfile,
  }), [session, register, completeProfile, login, logout, refreshProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

