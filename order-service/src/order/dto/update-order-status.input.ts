import { InputType, Field, ID } from '@nestjs/graphql';
import { IsUUID } from 'class-validator';
import { OrderStatus } from '../../@generated/prisma/order-status.enum';

@InputType()
export class UpdateOrderStatusInput {
  @Field(() => ID)
  @IsUUID()
  id: string;

  @Field(() => OrderStatus)
  status: OrderStatus;
}