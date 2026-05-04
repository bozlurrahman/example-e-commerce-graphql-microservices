import { Module } from "@nestjs/common";
import { GraphQLModule } from "@nestjs/graphql";
import { ApolloGatewayDriver, ApolloGatewayDriverConfig } from "@nestjs/apollo";
import { IntrospectAndCompose, RemoteGraphQLDataSource } from "@apollo/gateway";
import Redis from "ioredis";
import * as jwt from "jsonwebtoken";

const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379");

// Forwards decoded user context as trusted headers to subgraphs
class AuthenticatedDataSource extends RemoteGraphQLDataSource {
  willSendRequest({ request, context }: any) {
    if (context?.userId) {
      request.http.headers.set("x-user-id", context.userId);
      request.http.headers.set("x-user-role", context.userRole || "CUSTOMER");
    }
    // Internal secret so services can confirm request came from gateway
    request.http.headers.set(
      "x-internal-secret",
      process.env.INTERNAL_SECRET || "internal-secret",
    );
  }
}

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloGatewayDriverConfig>({
      driver: ApolloGatewayDriver,
      server: {
        context: async ({ req }: any) => {
          const authHeader = req.headers["authorization"];
          const token = authHeader?.startsWith("Bearer ")
            ? authHeader.slice(7)
            : null;

          if (!token) return { userId: null, userRole: null };

          try {
            // Check token blacklist in Redis (set on logout)
            const isBlacklisted = await redis.get(`blacklist:${token}`);
            if (isBlacklisted) return { userId: null, userRole: null };

            const payload = jwt.verify(
              token,
              process.env.JWT_SECRET || "secret",
            ) as { sub: string; role: string };

            return { userId: payload.sub, userRole: payload.role };
          } catch {
            return { userId: null, userRole: null };
          }
        },
      },
      gateway: {
        supergraphSdl: new IntrospectAndCompose({
          subgraphs: [
            {
              name: "users",
              url:
                process.env.USER_SERVICE_URL || "http://localhost:3001/graphql",
            },
            {
              name: "orders",
              url:
                process.env.ORDER_SERVICE_URL ||
                "http://localhost:3002/graphql",
            },
            {
              name: "products",
              url:
                process.env.PRODUCT_SERVICE_URL ||
                "http://localhost:3003/graphql",
            },
          ],
        }),
        buildService({ url }) {
          return new AuthenticatedDataSource({ url });
        },
      },
    }),
  ],
})
export class GatewayModule {}
