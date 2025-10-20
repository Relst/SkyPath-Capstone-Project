import { CustomError, CustomReturn } from "@/Errors/types";
import { router, type Href } from "expo-router";
import { create } from "zustand";

/**
 * Global store to hold the most recent error.
 */
export const useErrorStore = create<{
  currentError?: CustomError;
  setError: (err?: CustomError) => void;
}>(set => ({
  currentError: undefined,
  setError: err => set({ currentError: err }),
}));


/**
 * Redirects to the error page with the given error. Or another page if required.
 */
export function ErrorRedirect<T, U>(
  dalReturn: CustomReturn<T, U, CustomError>,
  redirectPath: Href = "/ErrorPage"
) {
  if (dalReturn.success) return dalReturn;

  // Save error to store
  useErrorStore.getState().setError(dalReturn.error);

  // Navigate to error page
  router.replace(redirectPath);

  // Return undefined so caller doesn't keep using the result
  return undefined;
}

