import { Directive, Field, ID, ObjectType } from '@nestjs/graphql';

// Federation reference type — only id is needed to trigger @ResolveReference
// in User service. Gateway fetches name, email etc. from there automatically.
export interface UserReference {
  __typename: 'User';
  id: string;
}

// ─────────────────────────────────────────────────────────────────
// This is NOT backed by any Prisma model in this service.
// It's a Federation stub — @key(fields: "id") matches the User
// service's @key, so the gateway can stitch full user data.
//
// When a query asks for order.user.name or order.user.email,
// the gateway automatically calls User service _entities resolver
// with { __typename: "User", id: order.userId }
// ─────────────────────────────────────────────────────────────────
@ObjectType()
@Directive('@extends')
@Directive('@key(fields: "id")')
export class User {
  @Field(() => ID)
  @Directive('@external')
  id: string;

  // @Field({ nullable: true })
  // @Directive('@external')
  // name: string;

  // @Field({ nullable: true })
  // @Directive('@external')
  // email: string;
}