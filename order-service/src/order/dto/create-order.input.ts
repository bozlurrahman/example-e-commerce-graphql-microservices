import { InputType, Field, Float, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ValidateNested, IsString, IsPositive, Min, ArrayMinSize } from 'class-validator';

@InputType()
export class OrderItemInput {
  @Field()
  @IsString()
  productId: string;

  @Field()
  @IsString()
  name: string;

  @Field(() => Float)
  @IsPositive()
  price: number;

  @Field(() => Int)
  @Min(1)
  quantity: number;
}

@InputType()
export class CreateOrderInput {
  @Field(() => [OrderItemInput])
  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  @Type(() => OrderItemInput)
  items: OrderItemInput[];
}