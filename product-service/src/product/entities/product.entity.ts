import { ObjectType, Field, ID, Float, Int, Directive } from '@nestjs/graphql';
import { ProductStatus } from '../../@generated/prisma/product-status.enum';

@ObjectType()
export class ProductImage {
  @Field(() => ID)
  id: string;

  @Field()
  url: string;

  @Field({ nullable: true })
  alt?: string;

  @Field()
  isPrimary: boolean;
}

@ObjectType()
export class Category {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field()
  slug: string;

  @Field({ nullable: true })
  description?: string;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

// ─────────────────────────────────────────────────────────────────────────
// Product is a Federation entity — other services (Order) can reference it
// by id. @key(fields: "id") + @shareable allows cross-service resolution.
// ─────────────────────────────────────────────────────────────────────────
@ObjectType()
@Directive('@key(fields: "id")')
export class Product {
  @Field(() => ID)
  @Directive('@shareable')
  id: string;

  @Field()
  @Directive('@shareable')
  name: string;

  @Field({ nullable: true })
  description?: string;

  @Field(() => Float)
  @Directive('@shareable')
  price: number;

  @Field(() => Int)
  stock: number;

  @Field()
  sku: string;

  @Field(() => Category)
  category: Category;

  @Field(() => [ProductImage])
  images: ProductImage[];

  @Field(() => ProductStatus)
  status: ProductStatus;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}