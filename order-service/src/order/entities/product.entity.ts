import { Directive, Field, ID, ObjectType, Float } from '@nestjs/graphql';

export interface ProductReference {
  __typename: 'Product';
  id: string;
}

// Federation stub — only @key field, same pattern as User stub
@ObjectType()
@Directive('@extends')
@Directive('@key(fields: "id")')
export class Product {
  @Field(() => ID)
  @Directive('@external')
  id: string;
}