import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const products = [
  { id: "prod_headphones", name: "Wireless Headphones", description: "Over-ear Bluetooth headphones with 30-hour battery life and active noise cancelling.", priceCents: 12900, seed: "headphones" },
  { id: "prod_keyboard", name: "Mechanical Keyboard", description: "Compact 75% hot-swappable mechanical keyboard with tactile switches.", priceCents: 8900, seed: "keyboard" },
  { id: "prod_mouse", name: "Ergonomic Mouse", description: "Vertical ergonomic mouse that reduces wrist strain, with adjustable DPI.", priceCents: 4500, seed: "mouse" },
  { id: "prod_webcam", name: "HD Webcam", description: "1080p webcam with autofocus, built-in dual microphones and privacy shutter.", priceCents: 5900, seed: "webcam" },
  { id: "prod_monitor", name: "27\" 4K Monitor", description: "27-inch IPS 4K display with USB-C power delivery and slim bezels.", priceCents: 32900, seed: "monitor" },
  { id: "prod_stand", name: "Aluminium Laptop Stand", description: "Foldable aluminium stand that lifts your laptop to eye level.", priceCents: 3500, seed: "stand" },
];

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "Admin12345!";

  await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      name: "Admin",
      role: "ADMIN",
      passwordHash: await bcrypt.hash(adminPassword, 12),
    },
  });

  await prisma.user.upsert({
    where: { email: "customer@example.com" },
    update: {},
    create: {
      email: "customer@example.com",
      name: "Demo Customer",
      role: "USER",
      passwordHash: await bcrypt.hash("Customer12345!", 12),
    },
  });

  for (const p of products) {
    await prisma.product.upsert({
      where: { id: p.id },
      update: { name: p.name, description: p.description, priceCents: p.priceCents },
      create: {
        id: p.id,
        name: p.name,
        description: p.description,
        priceCents: p.priceCents,
        imageUrl: `https://picsum.photos/seed/${p.seed}/600/400`,
      },
    });
  }

  console.log("Seed complete: 2 users, 6 products");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());