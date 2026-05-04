import { ObjectType, Field, ID, Float, Int, Directive } from '@nestjs/graphql';
import { Product } from './product.entity';

export interface ProductReference {
  __typename: 'Product';
  id: string;
}

@ObjectType()
@Directive('@key(fields: "id")')
export class OrderItem {
  @Field(() => ID)
  id: string;

  @Field()
  productId: string;     // stored in DB

  // ── Federation: resolved from Product service automatically ──
  @Field(() => Product, { nullable: true })
  product?: Product;

  @Field()
  name: string;

  @Field(() => Float)
  price: number;

  @Field(() => Int)
  quantity: number;
}