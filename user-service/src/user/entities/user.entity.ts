import { ObjectType, Field, ID, Directive } from '@nestjs/graphql';
import { Role } from '../../@generated/prisma/role.enum';

@ObjectType()
@Directive('@key(fields: "id")')
export class User {
  @Field(() => ID)
  @Directive('@shareable')   // ← This fixes the error
  id: string;

  @Field()
  email: string;

  @Field()
  name: string;

  @Field(() => Role)
  role: Role;

  @Field()
  isActive: boolean;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}