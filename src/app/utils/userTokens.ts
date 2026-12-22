import { Role } from "@prisma/client";
import config from "../../config";
import { generateToken } from "./jwt";

interface TokenUserPayload {
  id: string;
  email: string;
  role: Role;
}

export const createUserTokens = (user: TokenUserPayload) => {
  const jwtPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };

  const accessToken = generateToken(
    jwtPayload,
    config.jwt.jwt_secret,
    config.jwt.expires_in
  );

  const refreshToken = generateToken(
    jwtPayload,
    config.jwt.refresh_token_secret,
    config.jwt.refresh_token_expires_in
  );

  return { accessToken, refreshToken };
};
