import { Module } from '@nestjs/common';
import { ProductResolver } from './product.resolver';
import { ProductService } from './product.service';
import { Reflector } from '@nestjs/core';
import { GatewayAuthGuard } from '../auth/gateway-auth.guard';

@Module({
  providers: [ProductResolver, ProductService, GatewayAuthGuard, Reflector],
})
export class ProductModule {}