import { InputType, Field, Float, Int } from '@nestjs/graphql';
import { IsOptional, IsString, IsUUID, Min, IsNumber } from 'class-validator';
import { ProductStatus } from '../../@generated/prisma/product-status.enum';

@InputType()
export class ProductFilterInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  search?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  minPrice?: number;

  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  maxPrice?: number;

  @Field(() => ProductStatus, { nullable: true })
  @IsOptional()
  status?: ProductStatus;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @Min(1)
  page?: number;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @Min(1)
  limit?: number;
}

@InputType()
export class CreateCategoryInput {
  @Field()
  @IsString()
  name: string;

  @Field()
  @IsString()
  slug: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  description?: string;
}