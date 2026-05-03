import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import Redis from 'ioredis';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  private redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(email: string, name: string, password: string) {
    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) throw new ConflictException('Email already in use');

    const hashed = await bcrypt.hash(password, 12);
    return this.prisma.user.create({
      data: { email, name, password: hashed },
    });
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    if (!user.isActive) throw new UnauthorizedException('Account is deactivated');

    const payload = { sub: user.id, role: user.role };
    const accessToken = this.jwtService.sign(payload);

    // Cache session info in Redis for fast access
    await this.redis.setex(
      `session:${user.id}`,
      86400,
      JSON.stringify({ id: user.id, email: user.email, role: user.role }),
    );

    return { accessToken, user };
  }

  async logout(token: string, userId: string) {
    try {
      const decoded = this.jwtService.decode(token) as { exp: number };
      const ttl = decoded.exp - Math.floor(Date.now() / 1000);
      if (ttl > 0) {
        // Blacklist the token — gateway checks this on every request
        await this.redis.setex(`blacklist:${token}`, ttl, '1');
      }
      await this.redis.del(`session:${userId}`);
    } catch {
      // Ignore decode errors on logout
    }
    return true;
  }
}