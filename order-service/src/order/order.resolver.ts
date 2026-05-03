import {
  Resolver,
  Query,
  Mutation,
  Args,
  ResolveField,
  Parent,
  ResolveReference,
  Context,
  ID,
} from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { Order } from './entities/order.entity';
import { User, UserReference } from './entities/user.entity';
import { OrderService } from './order.service';
import { GatewayAuthGuard } from '../auth/gateway-auth.guard';
import { CreateOrderInput } from './dto/create-order.input';
import { UpdateOrderStatusInput } from './dto/update-order-status.input';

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
    const userId = ctx.req.headers['x-user-id'];
    return this.orderService.findByUserId(userId);
  }

  @Query(() => Order)
  @UseGuards(GatewayAuthGuard)
  async order(
    @Args('id', { type: () => ID }) id: string,
    @Context() ctx: any,
  ): Promise<Order> {
    const userId = ctx.req.headers['x-user-id'];
    return this.orderService.findOne(id, userId) as any;
  }

  @Query(() => [Order])
  @UseGuards(GatewayAuthGuard)
  async allOrders(@Context() ctx: any): Promise<Order[]> {
    const role = ctx.req.headers['x-user-role'];
    if (role !== 'ADMIN') throw new Error('Admin only');
    return this.orderService.findAll() as any;
  }

  // ─── Mutations ────────────────────────────────────────────────────────────
  @Mutation(() => Order)
  @UseGuards(GatewayAuthGuard)
  async createOrder(
    @Args('input') input: CreateOrderInput,
    @Context() ctx: any,
  ): Promise<Order> {
    const userId = ctx.req.headers['x-user-id'];
    return this.orderService.create(userId, input) as any;
  }

  @Mutation(() => Order)
  @UseGuards(GatewayAuthGuard)
  async updateOrderStatus(
    @Args('input') input: UpdateOrderStatusInput,
    @Context() ctx: any,
  ): Promise<Order> {
    const userId = ctx.req.headers['x-user-id'];
    const userRole = ctx.req.headers['x-user-role'];
    return this.orderService.updateStatus(input, userId, userRole) as any;
  }
}