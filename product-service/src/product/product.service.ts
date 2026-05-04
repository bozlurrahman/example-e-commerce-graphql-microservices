import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductInput } from './dto/create-product.input';
import { UpdateProductInput } from './dto/update-product.input';
import { ProductFilterInput, CreateCategoryInput } from './dto/product-filter.input';
import { Prisma } from '@prisma/client';
import Redis from 'ioredis';

const PRODUCT_INCLUDE = {
  category: true,
  images: true,
} as const;

@Injectable()
export class ProductService {
  private redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

  constructor(private prisma: PrismaService) {}

  // ── Products ─────────────────────────────────────────────────────────────

  async findAll(filter?: ProductFilterInput) {
    const page  = filter?.page  ?? 1;
    const limit = filter?.limit ?? 20;
    const skip  = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      ...(filter?.search && {
        OR: [
          { name:        { contains: filter.search, mode: 'insensitive' } },
          { description: { contains: filter.search, mode: 'insensitive' } },
          { sku:         { contains: filter.search, mode: 'insensitive' } },
        ],
      }),
      ...(filter?.categoryId && { categoryId: filter.categoryId }),
      ...(filter?.status     && { status: filter.status }),
      ...((filter?.minPrice || filter?.maxPrice) && {
        price: {
          ...(filter.minPrice && { gte: filter.minPrice }),
          ...(filter.maxPrice && { lte: filter.maxPrice }),
        },
      }),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include: PRODUCT_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findById(id: string) {
    const cacheKey = `product:${id}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const product = await this.prisma.product.findUnique({
      where: { id },
      include: PRODUCT_INCLUDE,
    });
    if (!product) throw new NotFoundException(`Product ${id} not found`);

    await this.redis.setex(cacheKey, 300, JSON.stringify(product));
    return product;
  }

  // Called by Federation @ResolveReference — must handle multiple ids at once
  async findManyByIds(ids: string[]) {
    return this.prisma.product.findMany({
      where: { id: { in: ids } },
      include: PRODUCT_INCLUDE,
    });
  }

  async create(input: CreateProductInput) {
    const exists = await this.prisma.product.findUnique({
      where: { sku: input.sku },
    });
    if (exists) throw new ConflictException(`SKU "${input.sku}" already exists`);

    const product = await this.prisma.product.create({
      data: {
        name:        input.name,
        description: input.description,
        price:       input.price,
        stock:       input.stock,
        sku:         input.sku,
        categoryId:  input.categoryId,
        images: input.images?.length
          ? { create: input.images }
          : undefined,
      },
      include: PRODUCT_INCLUDE,
    });

    await this.invalidateProductCache(product.id);
    return product;
  }

  async update(input: UpdateProductInput) {
    await this.findById(input.id); // ensure exists

    const product = await this.prisma.product.update({
      where: { id: input.id },
      data: {
        ...(input.name        && { name: input.name }),
        ...(input.description && { description: input.description }),
        ...(input.price       && { price: input.price }),
        ...(input.stock !== undefined && { stock: input.stock }),
        ...(input.status      && { status: input.status }),
      },
      include: PRODUCT_INCLUDE,
    });

    await this.invalidateProductCache(product.id);
    return product;
  }

  async decrementStock(id: string, quantity: number) {
    const product = await this.prisma.product.update({
      where: { id },
      data: { stock: { decrement: quantity } },
      include: PRODUCT_INCLUDE,
    });
    await this.invalidateProductCache(id);
    return product;
  }

  async delete(id: string) {
    await this.findById(id);
    await this.prisma.product.delete({ where: { id } });
    await this.invalidateProductCache(id);
    return true;
  }

  // ── Categories ────────────────────────────────────────────────────────────

  async findAllCategories() {
    const cached = await this.redis.get('categories:all');
    if (cached) return JSON.parse(cached);

    const categories = await this.prisma.category.findMany({
      orderBy: { name: 'asc' },
    });

    await this.redis.setex('categories:all', 300, JSON.stringify(categories));
    return categories;
  }

  async createCategory(input: CreateCategoryInput) {
    const exists = await this.prisma.category.findUnique({
      where: { slug: input.slug },
    });
    if (exists) throw new ConflictException(`Slug "${input.slug}" already exists`);

    const category = await this.prisma.category.create({ data: input });
    await this.redis.del('categories:all');
    return category;
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  private async invalidateProductCache(id: string) {
    await this.redis.del(`product:${id}`);
  }
}