import { PrismaClient, ProductStatus } from '@prisma/client';
import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
const connectionString = `${process.env.PRODUCT_DATABASE_URL}`;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });


async function main() {
  console.log('🌱 Seeding...');

  // ── Categories ─────────────────────────────────────────────────
  const electronics = await prisma.category.upsert({
    where: { slug: 'electronics' },
    update: {},
    create: {
      name: 'Electronics',
      slug: 'electronics',
      description: 'Electronic devices and gadgets',
    },
  });
  console.log('✅ Category created:', electronics.name);

  const accessories = await prisma.category.upsert({
    where: { slug: 'accessories' },
    update: {},
    create: {
      name: 'Accessories',
      slug: 'accessories',
      description: 'Product accessories and peripherals',
    },
  });
  console.log('✅ Category created:', accessories.name);

  // ── Products ───────────────────────────────────────────────────
  const laptop = await prisma.product.upsert({
    where: { sku: 'LAPTOP-001' },
    update: {},
    create: {
      name: 'Pro Laptop 15"',
      description: 'High performance laptop for developers',
      price: 999.99,
      stock: 50,
      sku: 'LAPTOP-001',
      status: ProductStatus.ACTIVE,
      categoryId: electronics.id,
      images: {
        create: [
          {
            url: 'https://example.com/laptop.jpg',
            alt: 'Pro Laptop',
            isPrimary: true,
          },
        ],
      },
    },
  });
  console.log('✅ Product created:', laptop.name);

  const mouse = await prisma.product.upsert({
    where: { sku: 'MOUSE-001' },
    update: {},
    create: {
      name: 'Wireless Mouse',
      description: 'Ergonomic wireless mouse',
      price: 29.99,
      stock: 200,
      sku: 'MOUSE-001',
      status: ProductStatus.ACTIVE,
      categoryId: accessories.id,
      images: {
        create: [
          {
            url: 'https://example.com/mouse.jpg',
            alt: 'Wireless Mouse',
            isPrimary: true,
          },
        ],
      },
    },
  });
  console.log('✅ Product created:', mouse.name);

  const keyboard = await prisma.product.upsert({
    where: { sku: 'KB-001' },
    update: {},
    create: {
      name: 'Mechanical Keyboard',
      description: 'RGB mechanical keyboard with Cherry MX switches',
      price: 149.99,
      stock: 75,
      sku: 'KB-001',
      status: ProductStatus.ACTIVE,
      categoryId: accessories.id,
      images: {
        create: [
          {
            url: 'https://example.com/keyboard.jpg',
            alt: 'Mechanical Keyboard',
            isPrimary: true,
          },
        ],
      },
    },
  });
  console.log('✅ Product created:', keyboard.name);

  console.log('\n🎉 Seed complete!');
  console.log(`   Laptop  ID: ${laptop.id}`);
  console.log(`   Mouse   ID: ${mouse.id}`);
  console.log(`   Keyboard ID: ${keyboard.id}`);
  console.log('\n   Use these IDs when creating orders.');
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool.end();
  })
  .catch(async (e) => {
    console.error('❌ Seed failed:', e);
    await prisma.$disconnect();
    await pool.end();
    process.exit(1);
  });