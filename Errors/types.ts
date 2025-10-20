import { DrizzleQueryError } from "drizzle-orm";

export type CustomReturn<T, U, E extends CustomError = CustomError> =
  | {
        success : true
        data : T
        functionName? : string
        args? : U
    }
  | {
        success : false
        error : E
        functionName? : string
        args? : U
    }


export type CustomError =
  | {
      type: "drizzle-error";
      error: DrizzleQueryError;
    }
  | {
      type: "api-failure";
      message: string;
      context?: { ids?: string[] }; // store extra info (can be truncated later)
    }
  | {
      type: "setup-failure";
      message: string;
    }
  | {
      type: "unknown-error";
      error: unknown;
    };

export class ThrowableCustomError extends Error {
    error: CustomError

    constructor(error: CustomError) {
        super("ThrowableDalError");
        this.error = error;
    }
}



export function createSuccessReturn<T, U>(data : T, functionName? : string, args? : U): CustomReturn<T, U> {
    return {success: true, data, functionName, args};
}

export function createErrorReturn<E extends CustomError>(error: E,): CustomReturn<never, never> {
  return { success: false, error }
}

