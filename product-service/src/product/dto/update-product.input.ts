import { InputType, Field, ID, Float, Int } from '@nestjs/graphql';
import { IsUUID, IsOptional, IsString, IsNumber, IsPositive, Min } from 'class-validator';
import { ProductStatus } from '../../@generated/prisma/product-status.enum';

@InputType()
export class UpdateProductInput {
  @Field(() => ID)
  @IsUUID()
  id: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  name?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  description?: string;

  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  price?: number;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @Min(0)
  stock?: number;

  @Field(() => ProductStatus, { nullable: true })
  @IsOptional()
  status?: ProductStatus;
}