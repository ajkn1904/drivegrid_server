import crypto from "crypto";

export const getTransactionId = (): string => {
  return `DG-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
};
