import { Response } from "express";
import config from "../../config";

interface AuthTokens {
  accessToken?: string;
  refreshToken?: string;
}

const getCookieOptions = (maxAgeMs: number) => ({
  httpOnly: true,
  secure: config.is_prod,
  sameSite: (config.is_prod ? "none" : "lax") as "none" | "lax",
  maxAge: maxAgeMs,
  path: "/",
});

export const setAuthCookie = (res: Response, tokenInfo: AuthTokens) => {
  if (tokenInfo.accessToken) {
    res.cookie("accessToken", tokenInfo.accessToken, getCookieOptions(24 * 60 * 60 * 1000));
  }

  if (tokenInfo.refreshToken) {
    res.cookie(
      "refreshToken",
      tokenInfo.refreshToken,
      getCookieOptions(30 * 24 * 60 * 60 * 1000)
    );
  }
};

export const clearAuthCookie = (res: Response) => {
  const base = {
    httpOnly: true,
    secure: config.is_prod,
    sameSite: (config.is_prod ? "none" : "lax") as "none" | "lax",
    path: "/",
  };
  res.clearCookie("accessToken", base);
  res.clearCookie("refreshToken", base);
};
