import { ObjectType, Field, ID, Float, Directive } from '@nestjs/graphql';
import { OrderStatus } from '../../@generated/prisma/order-status.enum';
import { User } from './user.entity';
import { OrderItem } from './order-item.entity';
import { $Enums, Prisma } from '@prisma/client';

@ObjectType()
@Directive('@key(fields: "id")')
export class Order {
  @Field(() => ID)
  id: string;

  // userId is stored in DB but NOT exposed to clients — user field is used instead
  userId: string;

  // ─────────────────────────────────────────────────────────────────────
  // This field is resolved via @ResolveField in the resolver.
  // It returns { id: order.userId }, which Federation uses to
  // call User service and merge the full User object automatically.
  // No Prisma join. No HTTP call from your code. Federation handles it.
  // ─────────────────────────────────────────────────────────────────────
  @Field(() => User, { nullable: true })
  user?: User;

  @Field(() => OrderStatus)
  status: $Enums.OrderStatus;

  @Field(() => Float)
  totalPrice: number;

  @Field(() => [OrderItem])
  items: OrderItem[];

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}