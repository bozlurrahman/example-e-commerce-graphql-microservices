import { ObjectType, Field, ID, Float, Int } from '@nestjs/graphql';


@ObjectType()
export class OrderItem {
  @Field(() => ID)
  id: string;

  @Field()
  productId: string;

  @Field()
  name: string;

  @Field(() => Float)
  price: number;

  @Field(() => Int)
  quantity: number;
}