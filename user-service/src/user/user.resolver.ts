import {
  Resolver,
  Query,
  Mutation,
  Args,
  ResolveReference,
  Context,
} from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { User } from './entities/user.entity';         // ← use manual entity, NOT @generated
import { UserService } from './user.service';
import { AuthService } from '../auth/auth.service';
import { GatewayAuthGuard, Roles } from '../auth/gateway-auth.guard';
import { LoginInput } from './dto/login.input';
import { RegisterInput } from './dto/register.input';
import { AuthPayload } from './dto/auth-payload.model';

@Resolver(() => User)
export class UserResolver {
  constructor(
    private userService: UserService,
    private authService: AuthService,
  ) {}

  // ─── Federation: called by gateway when Order service needs user data ───
  @ResolveReference()
  resolveReference(ref: { __typename: string; id: string }) {
    return this.userService.findById(ref.id);
  }

  // ─── Public Mutations ────────────────────────────────────────────────────
  @Mutation(() => AuthPayload)
  async register(@Args('input') input: RegisterInput): Promise<AuthPayload> {
    await this.authService.register(input.email, input.name, input.password);
    return this.authService.login(input.email, input.password) as any;
  }

  @Mutation(() => AuthPayload)
  async login(@Args('input') input: LoginInput): Promise<AuthPayload> {
    return this.authService.login(input.email, input.password) as any;
  }

  // ─── Protected Mutations ─────────────────────────────────────────────────
  @Mutation(() => Boolean)
  @UseGuards(GatewayAuthGuard)
  async logout(@Context() ctx: any): Promise<boolean> {
    const token = ctx.req.headers['authorization']?.slice(7);
    const userId = ctx.req.headers['x-user-id'];
    return this.authService.logout(token, userId);
  }

  // ─── Protected Queries ───────────────────────────────────────────────────
  @Query(() => User)
  @UseGuards(GatewayAuthGuard)
  async me(@Context() ctx: any): Promise<User> {
    return this.userService.findById(ctx.req.headers['x-user-id']);
  }

  @Query(() => [User])
  @UseGuards(GatewayAuthGuard)
  @Roles('ADMIN')
  async users(): Promise<User[]> {
    return this.userService.findAll()  as any;
  }
}