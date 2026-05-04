import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloFederationDriver, ApolloFederationDriverConfig } from '@nestjs/apollo';
import { JwtModule } from '@nestjs/jwt';
import { join } from 'path';
import { PrismaModule } from './prisma/prisma.module';
import { ProductModule } from './product/product.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    GraphQLModule.forRoot<ApolloFederationDriverConfig>({
      driver: ApolloFederationDriver,
      autoSchemaFile: {
        federation: 2,
        path: join(process.cwd(), 'src/@generated/schema.gql'),
      },
      sortSchema: true,
      context: ({ req }: any) => ({ req }),
      // ── Add buildSchemaOptions to include Federation v2 link ──
      buildSchemaOptions: {
        directives: [],
      },
    }),
    PrismaModule,
    ProductModule,
  ],
})
export class AppModule {}