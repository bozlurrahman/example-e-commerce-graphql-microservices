import { Directive, ObjectType, Field, ID } from '@nestjs/graphql';

// Override the generated User model with Federation directives
// This is used ONLY for Federation — Prisma still uses @generated/user/user.model
@ObjectType('User')
@Directive('@key(fields: "id")')
export class UserFederation {
  @Field(() => ID)
  @Directive('@shareable')
  id: string;
}