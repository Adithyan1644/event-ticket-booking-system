import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { UserRepository } from '../repositories/user.repository';
import { LoginInput, RegisterInput } from '../validators/auth.validator';

export class AuthService {
  private userRepository: UserRepository;

  constructor(userRepository = new UserRepository()) {
    this.userRepository = userRepository;
  }

  private getJwtSecret(): string {
    return process.env.JWT_SECRET || 'fallback-dev-secret';
  }

  async register(input: RegisterInput) {
    const existing = await this.userRepository.findByEmail(input.email);
    if (existing) {
      const error = new Error('Email is already registered') as Error & { statusCode?: number };
      error.statusCode = 409;
      throw error;
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await this.userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: Role.USER,
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }

  async login(input: LoginInput) {
    const user = await this.userRepository.findByEmail(input.email);
    if (!user) {
      const error = new Error('Invalid email or password') as Error & { statusCode?: number };
      error.statusCode = 401;
      throw error;
    }

    const isValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isValid) {
      const error = new Error('Invalid email or password') as Error & { statusCode?: number };
      error.statusCode = 401;
      throw error;
    }

    const expiresIn = (process.env.JWT_EXPIRES_IN || '1d') as jwt.SignOptions['expiresIn'];
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      this.getJwtSecret(),
      { expiresIn }
    );

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
    };
  }
}
