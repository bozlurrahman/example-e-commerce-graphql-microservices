import { Module } from '@nestjs/common';
import { OrderResolver, OrderItemResolver } from './order.resolver';
import { OrderService } from './order.service';

@Module({
  providers: [OrderResolver, OrderItemResolver, OrderService],
})
export class OrderModule {}