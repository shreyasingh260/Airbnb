import { NextResponse } from "next/server";
import { compareHotelsService, filterHotels } from "@/lib/hotelService";
import { compareTwoHotels, ComparisonSearchParams } from "@/lib/priceCalculator";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const destination = searchParams.get("destination") || undefined;
    const checkIn = searchParams.get("checkIn") || undefined;
    const checkOut = searchParams.get("checkOut") || undefined;
    const guests = searchParams.get("guests")
      ? parseInt(searchParams.get("guests")!, 10)
      : undefined;
    const rooms = searchParams.get("rooms")
      ? parseInt(searchParams.get("rooms")!, 10)
      : undefined;
    const category = searchParams.get("category") || undefined;
    const sortBy = (searchParams.get("sortBy") as any) || "lowest-total";
    const hotelIdsParam = searchParams.get("hotelIds");
    const hotelIds = hotelIdsParam ? hotelIdsParam.split(",") : undefined;

    const stayParams: ComparisonSearchParams = {
      destination,
      checkIn,
      checkOut,
      guests,
      rooms,
    };

    const result = await compareHotelsService(
      stayParams,
      { destination, guests, rooms, category, hotelIds },
      sortBy
    );

    // If exactly 2 hotels are being compared, calculate direct pairwise diff
    let pairwise = null;
    if (result.hotels.length === 2) {
      pairwise = compareTwoHotels(result.hotels[0], result.hotels[1]);
    }

    return NextResponse.json({
      success: true,
      data: result,
      pairwise,
      meta: {
        searchedDestination: destination || "All Destinations",
        checkIn: checkIn || null,
        checkOut: checkOut || null,
        guests: guests || 2,
        rooms: rooms || 1,
        totalCompared: result.hotels.length,
        disclaimer:
          "Prices are estimated calculations based on property base rates, taxes, and service fees for demonstration.",
      },
    });
  } catch (error: any) {
    console.error("Error in /api/compare:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to calculate hotel comparisons",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      destination,
      checkIn,
      checkOut,
      guests = 2,
      rooms = 1,
      category,
      sortBy = "lowest-total",
      hotelIds,
      hotelAId,
      hotelBId,
    } = body;

    const stayParams: ComparisonSearchParams = {
      destination,
      checkIn,
      checkOut,
      guests,
      rooms,
    };

    const targetHotelIds =
      hotelIds || (hotelAId && hotelBId ? [hotelAId, hotelBId] : undefined);

    const result = await compareHotelsService(
      stayParams,
      { destination, guests, rooms, category, hotelIds: targetHotelIds },
      sortBy
    );

    let pairwise = null;
    if (result.hotels.length >= 2) {
      const hA = hotelAId
        ? result.hotels.find((h) => h.id === hotelAId) || result.hotels[0]
        : result.hotels[0];
      const hB = hotelBId
        ? result.hotels.find((h) => h.id === hotelBId) || result.hotels[1]
        : result.hotels[1];

      pairwise = compareTwoHotels(hA, hB);
    }

    return NextResponse.json({
      success: true,
      data: result,
      pairwise,
      meta: {
        disclaimer:
          "Prices are estimated calculations based on property base rates, taxes, and service fees for demonstration.",
      },
    });
  } catch (error: any) {
    console.error("Error in POST /api/compare:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to calculate hotel comparisons",
      },
      { status: 500 }
    );
  }
}
