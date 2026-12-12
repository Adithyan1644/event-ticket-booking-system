import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { UserRepository } from '../repositories/user.repository';
import { LoginInput, RegisterInput } from '../validators/auth.validator';
import { AppError } from '../utils/AppError';

export class AuthService {
  private userRepository: UserRepository;

  constructor(userRepository = new UserRepository()) {
    this.userRepository = userRepository;
  }

  private getJwtSecret(): string {
    return process.env.JWT_SECRET || 'fallback-dev-secret';
  }

  private toSafeUser(user: {
    id: number;
    name: string;
    email: string;
    role: Role;
    createdAt: Date;
  }) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }

  async register(input: RegisterInput) {
    const existing = await this.userRepository.findByEmail(input.email);
    if (existing) {
      throw new AppError('Email is already registered', 409);
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await this.userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: Role.USER,
    });

    return this.toSafeUser(user);
  }

  async login(input: LoginInput) {
    const user = await this.userRepository.findByEmail(input.email);
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const isValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isValid) {
      throw new AppError('Invalid email or password', 401);
    }

    const expiresIn = (process.env.JWT_EXPIRES_IN || '1d') as jwt.SignOptions['expiresIn'];
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      this.getJwtSecret(),
      { expiresIn }
    );

    return {
      token,
      user: this.toSafeUser(user),
    };
  }
}
