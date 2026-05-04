import {
  Resolver,
  Query,
  Mutation,
  Args,
  ResolveReference,
  ID,
} from "@nestjs/graphql";
import { UseGuards } from "@nestjs/common";
import { Product, Category } from "./entities/product.entity";
import { ProductService } from "./product.service";
import { GatewayAuthGuard, Roles } from "../auth/gateway-auth.guard";
import { CreateProductInput } from "./dto/create-product.input";
import { UpdateProductInput } from "./dto/update-product.input";
import {
  ProductFilterInput,
  CreateCategoryInput,
} from "./dto/product-filter.input";
import { PaginatedProducts } from "./dto/paginated-product.model";

@Resolver(() => Product)
export class ProductResolver {
  constructor(private productService: ProductService) {}

  // ── Federation ────────────────────────────────────────────────────────────
  // Called by gateway when Order service references a Product by id
  @ResolveReference()
  async resolveReference(ref: { __typename: string; id: string }) {
    return this.productService.findById(ref.id);
  }

  // ── Public Queries (no auth — browsing products is public) ────────────────
  @Query(() => PaginatedProducts)
  async products(
    @Args("filter", { nullable: true }) filter?: ProductFilterInput,
  ): Promise<PaginatedProducts> {
    return this.productService.findAll(filter) as any;
  }

  @Query(() => Product)
  async product(@Args("id", { type: () => ID }) id: string): Promise<Product> {
    return this.productService.findById(id);
  }

  @Query(() => [Category])
  async categories(): Promise<Category[]> {
    return this.productService.findAllCategories();
  }

  // ── Admin Mutations ───────────────────────────────────────────────────────
  @Mutation(() => Product)
  @UseGuards(GatewayAuthGuard)
  @Roles("ADMIN")
  async createProduct(
    @Args("input") input: CreateProductInput,
  ): Promise<Product> {
    return this.productService.create(input) as any;
  }

  @Mutation(() => Product)
  @UseGuards(GatewayAuthGuard)
  @Roles("ADMIN")
  async updateProduct(
    @Args("input") input: UpdateProductInput,
  ): Promise<Product> {
    return this.productService.update(input) as any;
  }

  @Mutation(() => Boolean)
  @UseGuards(GatewayAuthGuard)
  @Roles("ADMIN")
  async deleteProduct(
    @Args("id", { type: () => ID }) id: string,
  ): Promise<boolean> {
    return this.productService.delete(id);
  }

  @Mutation(() => Category)
  @UseGuards(GatewayAuthGuard)
  @Roles("ADMIN")
  async createCategory(
    @Args("input") input: CreateCategoryInput,
  ): Promise<Category> {
    return this.productService.createCategory(input);
  }
}
