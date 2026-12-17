import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const products = [
  { id: "prod_headphones", name: "Wireless Headphones", description: "Over-ear Bluetooth headphones with 30-hour battery life and active noise cancelling.", priceCents: 12900, category: "Audio", stock: 25, image: "headphones" },
  { id: "prod_keyboard", name: "Mechanical Keyboard", description: "Compact 75% hot-swappable mechanical keyboard with tactile switches.", priceCents: 8900, category: "Peripherals", stock: 3, image: "keyboard" },
  { id: "prod_mouse", name: "Ergonomic Mouse", description: "Vertical ergonomic mouse that reduces wrist strain, with adjustable DPI.", priceCents: 4500, category: "Peripherals", stock: 40, image: "mouse" },
  { id: "prod_webcam", name: "HD Webcam", description: "1080p webcam with autofocus, built-in dual microphones and privacy shutter.", priceCents: 5900, category: "Peripherals", stock: 0, image: "webcam" },
  { id: "prod_monitor", name: "27\" 4K Monitor", description: "27-inch IPS 4K display with USB-C power delivery and slim bezels.", priceCents: 32900, category: "Displays", stock: 12, image: "monitor" },
  { id: "prod_stand", name: "Aluminium Laptop Stand", description: "Foldable aluminium stand that lifts your laptop to eye level.", priceCents: 3500, category: "Accessories", stock: 60, image: "stand" },
  { id: "prod_speaker", name: "Bluetooth Speaker", description: "Portable waterproof speaker with deep bass and 12-hour battery.", priceCents: 6900, category: "Audio", stock: 30, image: "speaker" },
  { id: "prod_hub", name: "USB-C Hub 7-in-1", description: "Adds HDMI, USB-A, SD card reader and 100W power pass-through to your laptop.", priceCents: 4900, category: "Accessories", stock: 8, image: "hub" },
  { id: "prod_mic", name: "USB Condenser Microphone", description: "Studio-quality cardioid microphone for streaming, podcasts and calls.", priceCents: 7900, category: "Audio", stock: 15, image: "mic" },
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

  // NOTE: re-running the seed resets stock to the values above (fine for demo data)
  for (const p of products) {
        const imageUrl = `/images/products/${p.image}.png`;
    await prisma.product.upsert({
      where: { id: p.id },
      update: {
        name: p.name,
        description: p.description,
        priceCents: p.priceCents,
        category: p.category,
        stock: p.stock,
        imageUrl,
      },
      create: {
        id: p.id,
        name: p.name,
        description: p.description,
        priceCents: p.priceCents,
        category: p.category,
        stock: p.stock,
        imageUrl,
      },
    });
  }

  console.log(`Seed complete: 2 users, ${products.length} products`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());