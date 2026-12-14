import { isDatabaseConfigured } from "@/lib/dbConfig";
import prisma from "@/lib/prismadb";
import { SAMPLE_HOTELS } from "@/lib/sampleData";

export interface IListingsParams {
  userId?: string;
  guestCount?: number;
  roomCount?: number;
  bathroomCount?: number;
  startDate?: string;
  endDate?: string;
  locationValue?: string;
  category?: string;
}

export default async function getListings(params: IListingsParams) {
  try {
    const {
      userId,
      roomCount,
      guestCount,
      bathroomCount,
      locationValue,
      startDate,
      endDate,
      category,
    } = params;

    let dbListings: any[] = [];

    // Attempt database query if MongoDB is configured
    try {
      if (isDatabaseConfigured()) {
        let query: any = {};

        if (userId) {
          query.userId = userId;
        }

        if (category) {
          query.category = category;
        }

        if (roomCount) {
          query.roomCount = {
            gte: +roomCount,
          };
        }

        if (guestCount) {
          query.guestCount = {
            gte: +guestCount,
          };
        }

        if (bathroomCount) {
          query.bathroomCount = {
            gte: +bathroomCount,
          };
        }

        if (locationValue) {
          query.locationValue = locationValue;
        }

        if (startDate && endDate) {
          query.NOT = {
            reservations: {
              some: {
                OR: [
                  {
                    endDate: { gte: startDate },
                    startDate: { lte: startDate },
                  },
                  {
                    startDate: { lte: endDate },
                    endDate: { gte: endDate },
                  },
                ],
              },
            },
          };
        }

        dbListings = await prisma.listing.findMany({
          where: query,
          orderBy: {
            createdAt: "desc",
          },
        });
      }
    } catch (dbError) {
      console.warn("Prisma query fallback to sample data:", dbError);
    }

    if (dbListings && dbListings.length > 0) {
      return dbListings.map((list) => ({
        ...list,
        createdAt: list.createdAt.toISOString(),
      }));
    }

    // Fallback to sample listings when DB is empty or disconnected
    let filteredSamples = SAMPLE_HOTELS.map((hotel) => ({
      id: hotel.id,
      title: hotel.title,
      description: hotel.description || "",
      imageSrc: hotel.imageSrc,
      category: hotel.category,
      roomCount: hotel.roomCount,
      bathroomCount: hotel.bathroomCount,
      guestCount: hotel.guestCount,
      locationValue: hotel.locationValue,
      userId: "sample_owner_id",
      price: hotel.price,
      createdAt: new Date().toISOString(),
    }));

    if (category) {
      filteredSamples = filteredSamples.filter(
        (item) => item.category.toLowerCase() === category.toLowerCase()
      );
    }

    if (locationValue) {
      filteredSamples = filteredSamples.filter(
        (item) => item.locationValue === locationValue
      );
    }

    if (roomCount) {
      filteredSamples = filteredSamples.filter(
        (item) => item.roomCount >= +roomCount
      );
    }

    if (guestCount) {
      filteredSamples = filteredSamples.filter(
        (item) => item.guestCount >= +guestCount
      );
    }

    if (bathroomCount) {
      filteredSamples = filteredSamples.filter(
        (item) => item.bathroomCount >= +bathroomCount
      );
    }

    return filteredSamples;
  } catch (error: any) {
    console.error("getListings error:", error);
    return [];
  }
}
