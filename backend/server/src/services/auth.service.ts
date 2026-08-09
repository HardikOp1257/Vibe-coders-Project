import jwt from 'jsonwebtoken';
import User from '../models/User';
import { env } from '../config/env';

/**
 * Registration Data Interface
 */
interface RegisterData {
  name: string;
  email: string;
  password: string;
}

/**
 * Login Data Interface
 */
interface LoginData {
  email: string;
  password: string;
}

/**
 * Auth Response Interface
 */
interface AuthResponse {
  user: {
    id: string;
    name: string;
    email: string;
    createdAt: Date;
    updatedAt: Date;
  };
  token: string;
}

/**
 * Generate JWT Token
 * Creates a signed JWT containing the user ID
 */
export function generateToken(userId: string): string {
  return jwt.sign(
    { userId },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN } as jwt.SignOptions
  );
}

/**
 * Register User
 * Creates a new user account
 * @throws Error if email already exists or validation fails
 */
export async function registerUser(data: RegisterData): Promise<AuthResponse> {
  const { name, email, password } = data;

  // Check if user already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new Error('Email already registered');
  }

  // Create new user (password will be hashed by pre-save middleware)
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
  });

  // Generate JWT token
  const token = generateToken(user._id.toString());

  // Return user data without password
  return {
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    token,
  };
}

/**
 * Login User
 * Authenticates a user and returns a JWT token
 * @throws Error if credentials are invalid
 */
export async function loginUser(data: LoginData): Promise<AuthResponse> {
  const { email, password } = data;

  // Find user and explicitly include password field
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  
  if (!user) {
    throw new Error('Invalid credentials');
  }

  // Compare password
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new Error('Invalid credentials');
  }

  // Generate JWT token
  const token = generateToken(user._id.toString());

  // Return user data without password
  return {
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    token,
  };
}
