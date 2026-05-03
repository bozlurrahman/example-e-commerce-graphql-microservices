import { InputType, Field } from '@nestjs/graphql';
import { IsEmail, MinLength, MaxLength } from 'class-validator';

@InputType()
export class RegisterInput {
  @Field()
  @IsEmail()
  email: string;

  @Field()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @Field()
  @MinLength(6)
  password: string;
}