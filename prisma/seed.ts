import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import { SAMPLE_HOTELS } from "../lib/sampleData";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting Airbnb database seed...");

  // Create demo admin / host user
  const hashedPassword = await bcrypt.hash("Airbnb2026!", 12);

  const demoUser = await prisma.user.upsert({
    where: { email: "demo@example.com" },
    update: {},
    create: {
      name: "Airbnb Host Concierge",
      email: "demo@example.com",
      hashedPassword,
      image:
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
    },
  });

  console.log(`👤 Demo host user ready: ${demoUser.email}`);

  // Seed sample hotels
  let seededCount = 0;
  for (const hotel of SAMPLE_HOTELS) {
    const existing = await prisma.listing.findFirst({
      where: { title: hotel.title },
    });

    if (!existing) {
      await prisma.listing.create({
        data: {
          title: hotel.title,
          description: hotel.description || "Luxury property for memorable stays.",
          imageSrc: hotel.imageSrc,
          category: hotel.category,
          roomCount: hotel.roomCount,
          bathroomCount: hotel.bathroomCount,
          guestCount: hotel.guestCount,
          locationValue: hotel.locationValue,
          price: hotel.price,
          userId: demoUser.id,
        },
      });
      seededCount++;
    }
  }

  console.log(`✅ Successfully seeded ${seededCount} hotel properties into database!`);
}

main()
  .catch((e) => {
    console.error("❌ Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
