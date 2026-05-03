import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

@Injectable()
export class GatewayAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const ctx = GqlExecutionContext.create(context);
    const req = ctx.getContext().req;

    const internalSecret = req.headers['x-internal-secret'];
    if (internalSecret !== (process.env.INTERNAL_SECRET || 'internal-secret')) {
      throw new ForbiddenException('Direct service access not allowed');
    }

    const userId = req.headers['x-user-id'];
    if (!userId) throw new UnauthorizedException('Authentication required');

    return true;
  }
}