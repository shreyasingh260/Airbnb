import { isDatabaseConfigured } from "@/lib/dbConfig";
import prisma from "@/lib/prismadb";
import { SAMPLE_HOTELS } from "@/lib/sampleData";

interface IParams {
  listingId?: string;
}

export default async function getListingById(params: IParams) {
  try {
    const { listingId } = params;

    if (!listingId) {
      return null;
    }

    try {
      if (isDatabaseConfigured()) {
        const listing = await prisma.listing.findUnique({
          where: {
            id: listingId,
          },
          include: {
            user: true,
          },
        });

        if (listing) {
          return {
            ...listing,
            createdAt: listing.createdAt.toString(),
            user: {
              ...listing.user,
              createdAt: listing.user.createdAt.toString(),
              updatedAt: listing.user.updatedAt.toString(),
              emailVerified: listing.user.emailVerified?.toString() || null,
            },
          };
        }
      }
    } catch (dbError) {
      console.warn("Prisma getListingById fallback to sample data:", dbError);
    }

    // Fallback to sample hotels
    const sampleHotel = SAMPLE_HOTELS.find((h) => h.id === listingId);
    if (sampleHotel) {
      return {
        id: sampleHotel.id,
        title: sampleHotel.title,
        description: sampleHotel.description || "",
        imageSrc: sampleHotel.imageSrc,
        category: sampleHotel.category,
        roomCount: sampleHotel.roomCount,
        bathroomCount: sampleHotel.bathroomCount,
        guestCount: sampleHotel.guestCount,
        locationValue: sampleHotel.locationValue,
        userId: "sample_owner_id",
        price: sampleHotel.price,
        createdAt: new Date().toISOString(),
        user: {
          id: "sample_owner_id",
          name: "Airbnb Premier Host",
          email: "concierge@example.com",
          image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
          hashedPassword: null,
          favoriteIds: [] as string[],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          emailVerified: new Date().toISOString(),
        },
      };
    }

    return null;
  } catch (error: any) {
    console.error("getListingById error:", error);
    return null;
  }
}
