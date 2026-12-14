import { isDatabaseConfigured } from "@/lib/dbConfig";
import prisma from "@/lib/prismadb";
import {
  analyzeAndCompareHotels,
  ComparisonSearchParams,
  HotelData,
} from "./priceCalculator";
import { SAMPLE_HOTELS } from "./sampleData";

export interface HotelFilterOptions {
  destination?: string;
  guests?: number;
  rooms?: number;
  category?: string;
  hotelIds?: string[];
}

/**
 * Normalizes a database listing into our standard HotelData interface.
 */
function normalizeListing(listing: any): HotelData {
  return {
    id: listing.id,
    title: listing.title,
    description: listing.description,
    imageSrc: listing.imageSrc,
    category: listing.category,
    locationValue: listing.locationValue,
    cityName: listing.locationValue,
    price: listing.price,
    rating: listing.rating || 4.8,
    reviewCount: listing.reviewCount || 45,
    roomCount: listing.roomCount || 1,
    bathroomCount: listing.bathroomCount || 1,
    guestCount: listing.guestCount || 2,
    starRating: listing.starRating || 5,
    cancellationPolicy:
      listing.cancellationPolicy ||
      "Free cancellation up to 48 hours before check-in",
    amenities: listing.amenities || [
      "High-Speed WiFi",
      "Air Conditioning",
      "Free Breakfast",
      "24/7 Support",
    ],
    user: listing.user,
  };
}

/**
 * Retrieves hotels from MongoDB if available, otherwise gracefully
 * falls back to the rich sample hotels collection.
 */
export async function getAllHotels(): Promise<HotelData[]> {
  try {
    if (isDatabaseConfigured()) {
      const dbListings = await prisma.listing.findMany({
        include: {
          user: true,
        },
      });

      if (dbListings && dbListings.length > 0) {
        const normalizedDb = dbListings.map(normalizeListing);
        // Combine DB listings with sample hotels to guarantee a rich comparison experience
        const existingIds = new Set(normalizedDb.map((h) => h.id));
        const nonDuplicateSamples = SAMPLE_HOTELS.filter(
          (s) => !existingIds.has(s.id)
        );
        return [...normalizedDb, ...nonDuplicateSamples];
      }
    }
  } catch (error) {
    // If DB is offline or not configured, fallback gracefully to sample hotels
    console.warn("Database unavailable, falling back to sample hotels:", error);
  }

  return SAMPLE_HOTELS;
}

/**
 * Filters hotels by destination, guests, rooms, category, or specific hotel IDs.
 */
export async function filterHotels(
  filters: HotelFilterOptions = {}
): Promise<HotelData[]> {
  const allHotels = await getAllHotels();

  return allHotels.filter((hotel) => {
    // Filter by specific IDs if provided
    if (filters.hotelIds && filters.hotelIds.length > 0) {
      if (!filters.hotelIds.includes(hotel.id)) {
        return false;
      }
    }

    // Filter by destination / city / country
    if (filters.destination && filters.destination.trim() !== "") {
      const dest = filters.destination.toLowerCase().trim();
      const matchCity = hotel.cityName?.toLowerCase().includes(dest);
      const matchTitle = hotel.title.toLowerCase().includes(dest);
      const matchDesc = hotel.description?.toLowerCase().includes(dest);
      const matchLoc = hotel.locationValue.toLowerCase().includes(dest);

      if (!matchCity && !matchTitle && !matchDesc && !matchLoc) {
        return false;
      }
    }

    // Filter by guest capacity
    if (filters.guests && filters.guests > 0) {
      if (hotel.guestCount < filters.guests) {
        return false;
      }
    }

    // Filter by room count
    if (filters.rooms && filters.rooms > 0) {
      if (hotel.roomCount < filters.rooms) {
        return false;
      }
    }

    // Filter by category
    if (filters.category && filters.category.trim() !== "") {
      if (
        hotel.category.toLowerCase() !== filters.category.toLowerCase()
      ) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Executes hotel price calculation and comparison across filtered properties.
 */
export async function compareHotelsService(
  searchParams: ComparisonSearchParams,
  filters: HotelFilterOptions = {},
  sortBy: "lowest-total" | "highest-rating" | "best-value" | "lowest-nightly" = "lowest-total"
) {
  let matchedHotels = await filterHotels(filters);

  // If destination search yielded no results, fallback to all hotels so user still has comparisons
  if (matchedHotels.length === 0 && filters.destination) {
    matchedHotels = await getAllHotels();
  }

  return analyzeAndCompareHotels(matchedHotels, searchParams, sortBy);
}
