import bcrypt from "bcryptjs";
import { AuthProvider, Role } from "@prisma/client";
import { OAuth2Client } from "google-auth-library";
import { StatusCodes } from "http-status-codes";
import config from "../../../config";
import AppError from "../../errors/AppError";
import { prisma } from "../../utils/prisma";
import { createUserTokens } from "../../utils/userTokens";
import { generateToken, verifyToken } from "../../utils/jwt";
import { safeUserSelect } from "../user/user.constant";
import { TGoogleLoginPayload, TLoginPayload, TRegisterPayload } from "./auth.validation";

const googleClient = new OAuth2Client(config.google_client_id || undefined);

const registerUser = async (payload: TRegisterPayload) => {
  const existing = await prisma.user.findUnique({
    where: { email: payload.email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(StatusCodes.CONFLICT, "An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(payload.password, config.salt_round);

  const user = await prisma.user.create({
    data: {
      name: payload.name,
      email: payload.email,
      passwordHash,
      phone: payload.phone,
      role: payload.role,
      authProvider: AuthProvider.CREDENTIALS,
    },
    select: safeUserSelect,
  });

  const tokens = createUserTokens(user);
  return { user, ...tokens };
};

const loginUser = async (payload: TLoginPayload) => {
  const userWithPassword = await prisma.user.findUnique({
    where: { email: payload.email },
    select: { ...safeUserSelect, passwordHash: true },
  });

  if (!userWithPassword) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "Invalid email or password");
  }

  if (!userWithPassword.passwordHash) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "This account uses Google sign-in. Please continue with Google."
    );
  }

  const isPasswordMatch = await bcrypt.compare(
    payload.password,
    userWithPassword.passwordHash
  );

  if (!isPasswordMatch) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "Invalid email or password");
  }

  if (userWithPassword.isBlocked) {
    throw new AppError(StatusCodes.FORBIDDEN, "Your account has been blocked by admin");
  }

  const { passwordHash: _removed, ...user } = userWithPassword;
  const tokens = createUserTokens(user);
  return { user, ...tokens };
};

const googleLogin = async (payload: TGoogleLoginPayload) => {
  if (!config.google_client_id) {
    throw new AppError(
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Google OAuth is not configured on the server"
    );
  }

  const ticket = await googleClient.verifyIdToken({
    idToken: payload.idToken,
    audience: config.google_client_id,
  });

  const googlePayload = ticket.getPayload();
  if (!googlePayload?.email || !googlePayload.email_verified || !googlePayload.sub) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "Google account could not be verified");
  }

  const email = googlePayload.email.toLowerCase();
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ googleId: googlePayload.sub }, { email }],
    },
    select: safeUserSelect,
  });

  let user = existing;

  if (!user) {
    user = await prisma.user.create({
      data: {
        name: googlePayload.name || email.split("@")[0],
        email,
        googleId: googlePayload.sub,
        avatarUrl: googlePayload.picture,
        role: Role.CUSTOMER,
        authProvider: AuthProvider.GOOGLE,
      },
      select: safeUserSelect,
    });
  } else if (!user.googleId) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        googleId: googlePayload.sub,
        avatarUrl: user.avatarUrl || googlePayload.picture,
      },
      select: safeUserSelect,
    });
  }

  if (user.isBlocked) {
    throw new AppError(StatusCodes.FORBIDDEN, "Your account has been blocked by admin");
  }

  const tokens = createUserTokens(user);
  return { user, ...tokens };
};

const refreshAccessToken = async (refreshToken: string) => {
  if (!refreshToken) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "Refresh token is required");
  }

  const decoded = verifyToken(refreshToken, config.jwt.refresh_token_secret);
  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
    select: { id: true, email: true, role: true, isBlocked: true },
  });

  if (!user) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "User account no longer exists");
  }

  if (user.isBlocked) {
    throw new AppError(StatusCodes.FORBIDDEN, "Your account has been blocked by admin");
  }

  const accessToken = generateToken(
    { userId: user.id, email: user.email, role: user.role },
    config.jwt.jwt_secret,
    config.jwt.expires_in
  );

  return { accessToken };
};

const getMe = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: safeUserSelect,
  });

  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  return user;
};

export const AuthService = {
  registerUser,
  loginUser,
  googleLogin,
  refreshAccessToken,
  getMe,
};
