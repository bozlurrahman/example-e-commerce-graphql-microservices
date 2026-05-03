import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderInput } from './dto/create-order.input';
import { UpdateOrderStatusInput } from './dto/update-order-status.input';
import Redis from 'ioredis';

@Injectable()
export class OrderService {
  private redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

  constructor(private prisma: PrismaService) {}

  async findByUserId(userId: string) {
    const cacheKey = `orders:user:${userId}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const orders = await this.prisma.order.findMany({
      where: { userId },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });

    await this.redis.setex(cacheKey, 60, JSON.stringify(orders));
    return orders;
  }

  async findById(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!order) throw new NotFoundException(`Order ${id} not found`);
    return order;
  }

  async findOne(id: string, userId: string) {
    const order = await this.findById(id);
    if (order.userId !== userId) throw new ForbiddenException('Access denied');
    return order;
  }

  async create(userId: string, input: CreateOrderInput) {
    const totalPrice = input.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );

    const order = await this.prisma.order.create({
      data: {
        userId,          // Plain string — no cross-DB FK constraint
        totalPrice,
        items: {
          create: input.items.map((item) => ({
            productId: item.productId,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
          })),
        },
      },
      include: { items: true },
    });

    // Bust cache so next query is fresh
    await this.redis.del(`orders:user:${userId}`);

    return order;
  }

  async updateStatus(input: UpdateOrderStatusInput, requesterId: string, requesterRole: string) {
    const order = await this.findById(input.id);

    // Only admin or the order owner can update
    if (requesterRole !== 'ADMIN' && order.userId !== requesterId) {
      throw new ForbiddenException('Access denied');
    }

    const updated = await this.prisma.order.update({
      where: { id: input.id },
      data: { status: input.status },
      include: { items: true },
    });

    await this.redis.del(`orders:user:${order.userId}`);
    return updated;
  }

  async findAll() {
    return this.prisma.order.findMany({
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
  }
}