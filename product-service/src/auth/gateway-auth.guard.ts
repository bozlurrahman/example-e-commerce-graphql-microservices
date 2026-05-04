import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Reflector } from '@nestjs/core';
import { SetMetadata } from '@nestjs/common';

export const Roles = (...roles: string[]) => SetMetadata('roles', roles);

@Injectable()
export class GatewayAuthGuard implements CanActivate {
  constructor(private reflector?: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const ctx = GqlExecutionContext.create(context);
    const req = ctx.getContext().req;

    // Verify request came from gateway (not direct access)
    const internalSecret = req.headers['x-internal-secret'];
    if (internalSecret !== (process.env.INTERNAL_SECRET || 'internal-secret')) {
      throw new ForbiddenException('Direct service access not allowed');
    }

    // Check decoded userId forwarded by gateway
    const userId = req.headers['x-user-id'];
    if (!userId) throw new UnauthorizedException('Authentication required');

    // Optional role check
    if (this.reflector) {
      const requiredRoles = this.reflector.get<string[]>('roles', context.getHandler());
      if (requiredRoles?.length) {
        const userRole = req.headers['x-user-role'];
        if (!requiredRoles.includes(userRole)) {
          throw new ForbiddenException('Insufficient permissions');
        }
      }
    }

    return true;
  }
}