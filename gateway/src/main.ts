import 'reflect-metadata';
import * as dotenv from 'dotenv';
dotenv.config();

import { NestFactory } from '@nestjs/core';
import { GatewayModule } from './gateway.module';

async function bootstrap() {
  const app = await NestFactory.create(GatewayModule);

  app.enableCors({
    origin: '*',
    methods: 'GET,POST',
  });

  await app.listen(3000);
  console.log('🚀 Gateway running at http://localhost:3000/graphql');
}
bootstrap();