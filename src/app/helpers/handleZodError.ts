import { ZodError } from "zod";
import { TErrorSource, TGenericErrorResponse } from "../interfaces/error.interface";

export const handleZodError = (err: ZodError): TGenericErrorResponse => {
  const errorSources: TErrorSource[] = err.issues.map((issue) => ({
    path: issue.path.join(".") || "body",
    message: issue.message,
  }));

  return {
    statusCode: 400,
    message: "Validation Error",
    errorSources,
  };
};
