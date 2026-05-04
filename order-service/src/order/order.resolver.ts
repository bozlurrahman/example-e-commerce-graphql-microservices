import {
  Resolver, Query, Mutation, Args, ResolveField,
  Parent, ResolveReference, Context, ID,
} from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { User } from './entities/user.entity';
import { Product, ProductReference } from './entities/product.entity';
import { OrderService } from './order.service';
import { GatewayAuthGuard } from '../auth/gateway-auth.guard';
import { CreateOrderInput } from './dto/create-order.input';
import { UpdateOrderStatusInput } from './dto/update-order-status.input';
import { UserReference } from './entities/user.entity';

// ── Order Resolver ────────────────────────────────────────────────────────
@Resolver(() => Order)
export class OrderResolver {
  constructor(private orderService: OrderService) {}

  // ─── Federation reference resolver ───────────────────────────────────────
  @ResolveReference()
  resolveReference(ref: { __typename: string; id: string }) {
    return this.orderService.findById(ref.id);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // KEY ANSWER TO CONFUSION 2 & 3:
  //
  // This @ResolveField tells Apollo Federation how to construct the User
  // reference for each Order. We return ONLY { id } — a "stub".
  //
  // The gateway then automatically calls the User service's @ResolveReference
  // with { __typename: "User", id: order.userId } to fetch full user data.
  //
  // Result for the client: order.user.id, order.user.name, order.user.email
  // — all resolved across two separate PostgreSQL databases transparently.
  // ─────────────────────────────────────────────────────────────────────────
  @ResolveField(() => User)
  user(@Parent() order: Order): UserReference {
    return { __typename: 'User', id: order.userId };
  }

  // ─── Queries ─────────────────────────────────────────────────────────────
  @Query(() => [Order])
  @UseGuards(GatewayAuthGuard)
  async myOrders(@Context() ctx: any): Promise<Order[]> {
    return this.orderService.findByUserId(ctx.req.headers['x-user-id']);
  }

  @Query(() => Order)
  @UseGuards(GatewayAuthGuard)
  async order(
    @Args('id', { type: () => ID }) id: string,
    @Context() ctx: any,
  ): Promise<Order> {
    return this.orderService.findOne(id, ctx.req.headers['x-user-id']) as any;
  }

  @Query(() => [Order])
  @UseGuards(GatewayAuthGuard)
  async allOrders(@Context() ctx: any): Promise<Order[]> {
    if (ctx.req.headers['x-user-role'] !== 'ADMIN') throw new Error('Admin only');
    return this.orderService.findAll() as any;
  }

  // ─── Mutations ────────────────────────────────────────────────────────────
  @Mutation(() => Order)
  @UseGuards(GatewayAuthGuard)
  async createOrder(
    @Args('input') input: CreateOrderInput,
    @Context() ctx: any,
  ): Promise<Order> {
    return this.orderService.create(ctx.req.headers['x-user-id'], input) as any;
  }

  @Mutation(() => Order)
  @UseGuards(GatewayAuthGuard)
  async updateOrderStatus(
    @Args('input') input: UpdateOrderStatusInput,
    @Context() ctx: any,
  ): Promise<Order> {
    return this.orderService.updateStatus(
      input,
      ctx.req.headers['x-user-id'],
      ctx.req.headers['x-user-role'],
    ) as any;
  }
}

// ── OrderItem Resolver — resolves product reference via Federation ─────────
@Resolver(() => OrderItem)
export class OrderItemResolver {
  @ResolveField(() => Product)
  product(@Parent() item: OrderItem): ProductReference {
    return { __typename: 'Product', id: item.productId };
  }
}