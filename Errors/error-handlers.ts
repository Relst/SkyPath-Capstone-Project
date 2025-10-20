import { ErrorRedirect } from "@/Errors/helpers";
import { CustomError, CustomReturn } from "@/Errors/types";

export function dalFormatErrorMessage(error: CustomError): string {
  switch (error.type) {
    case "drizzle-error":
      return `Database error: ${error.error.message}`;
    case "api-failure":
      return error.message;
    case "setup-failure":
      return `App setup failed: ${error.message}`;
    case "unknown-error":
      return `Unknown error: ${String(error.error)}`;
    default:
      return "An unexpected error occurred.";
  }
}

export function VerifySuccess<T, U, E extends CustomError>(Return: CustomReturn<T, U, E>): T {
  if (Return.success) {
    console.log(`✅ Successfully Executed function ${Return.functionName ?? "Not-Specified"} with arguments ${Return.args ?? "Not-Specified"}`);
    return Return.data;
  }
  ErrorRedirect(Return);
  throw Return.error;
}
