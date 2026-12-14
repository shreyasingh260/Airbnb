/**
 * Smart Price Calculator & Comparison Engine
 * Computes stay durations, accommodation costs, taxes, service fees,
 * discounts, and comparison analytics across hotel properties.
 */

export interface PriceBreakdown {
  pricePerNight: number;
  nights: number;
  rooms: number;
  guests: number;
  baseAccommodationCost: number;
  discountPercent: number;
  discountAmount: number;
  discountedAccommodationCost: number;
  taxRate: number;
  taxes: number;
  serviceFeeRate: number;
  serviceFee: number;
  cleaningFee: number;
  totalCost: number;
  effectiveNightlyRate: number;
}

export interface HotelData {
  id: string;
  title: string;
  description?: string;
  imageSrc: string;
  category: string;
  locationValue: string;
  cityName?: string;
  price: number; // Base price per night
  rating?: number;
  reviewCount?: number;
  roomCount: number;
  bathroomCount: number;
  guestCount: number;
  amenities?: string[];
  cancellationPolicy?: string;
  starRating?: number;
  user?: any;
}

export interface CalculatedHotelStay extends HotelData {
  breakdown: PriceBreakdown;
  valueScore: number;
  isCheapest?: boolean;
  isBestRated?: boolean;
  isBestValue?: boolean;
  priceDiffFromCheapest?: number;
  savingsVsCheapestPercent?: number;
}

export interface ComparisonSearchParams {
  checkIn?: string | Date;
  checkOut?: string | Date;
  guests?: number;
  rooms?: number;
  destination?: string;
  taxRate?: number;
  serviceFeeRate?: number;
  cleaningFeePerRoom?: number;
}

export interface ComparisonSummary {
  cheapestHotel: CalculatedHotelStay | null;
  bestRatedHotel: CalculatedHotelStay | null;
  bestValueHotel: CalculatedHotelStay | null;
  lowestTotalCost: number;
  highestTotalCost: number;
  maxPriceDifference: number;
  averageTotalCost: number;
  totalHotelsCount: number;
}

export interface PairwiseComparison {
  hotelA: CalculatedHotelStay;
  hotelB: CalculatedHotelStay;
  cheaperHotelId: string;
  priceDifference: number;
  nightlyDifference: number;
  percentageDifference: number;
  summaryText: string;
}

/**
 * Calculates number of nights between check-in and check-out.
 * Ensures a minimum of 1 night for valid stays.
 */
export function calculateStayNights(
  checkIn?: string | Date,
  checkOut?: string | Date
): number {
  if (!checkIn || !checkOut) return 1;

  const start = new Date(checkIn);
  const end = new Date(checkOut);

  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 1;

  const diffTime = end.getTime() - start.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return diffDays > 0 ? diffDays : 1;
}

/**
 * Smart Stay Cost Calculator
 * Total Accommodation Cost = Price Per Night × Nights × Rooms
 * Total Estimated Cost = Accommodation Cost + Taxes + Fees + Additional Charges - Discounts
 */
export function calculateHotelStayCost(params: {
  pricePerNight: number;
  nights: number;
  rooms?: number;
  guests?: number;
  taxRate?: number; // e.g. 0.12 for 12%
  serviceFeeRate?: number; // e.g. 0.05 for 5%
  cleaningFeePerRoom?: number; // flat per room
  customDiscountPercent?: number;
}): PriceBreakdown {
  const pricePerNight = Math.max(0, Math.round(params.pricePerNight));
  const nights = Math.max(1, Math.round(params.nights));
  const rooms = Math.max(1, Math.round(params.rooms || 1));
  const guests = Math.max(1, Math.round(params.guests || 2));

  // Base Accommodation Cost = Price Per Night × Number of Nights × Number of Rooms
  const baseAccommodationCost = pricePerNight * nights * rooms;

  // Length of stay discounts:
  // 5+ nights: 10% discount, 7+ nights: 15% discount
  let discountPercent = params.customDiscountPercent ?? 0;
  if (params.customDiscountPercent === undefined) {
    if (nights >= 7) {
      discountPercent = 0.15;
    } else if (nights >= 5) {
      discountPercent = 0.1;
    }
  }

  const discountAmount = Math.round(baseAccommodationCost * discountPercent);
  const discountedAccommodationCost = Math.max(0, baseAccommodationCost - discountAmount);

  // Taxes (default 12% standard hospitality tax/GST)
  const taxRate = params.taxRate !== undefined ? params.taxRate : 0.12;
  const taxes = Math.round(discountedAccommodationCost * taxRate);

  // Platform & booking service fees (default 5%)
  const serviceFeeRate = params.serviceFeeRate !== undefined ? params.serviceFeeRate : 0.05;
  const serviceFee = Math.round(discountedAccommodationCost * serviceFeeRate);

  // Cleaning and facility fee (proportional to rooms, default 25 per room per stay)
  const cleaningFeeRate = params.cleaningFeePerRoom !== undefined ? params.cleaningFeePerRoom : 25;
  const cleaningFee = Math.round(rooms * cleaningFeeRate);

  // Total Estimated Cost = Accommodation Cost + Taxes + Fees + Additional Charges
  const totalCost = discountedAccommodationCost + taxes + serviceFee + cleaningFee;

  const effectiveNightlyRate = Math.round(totalCost / (nights * rooms));

  return {
    pricePerNight,
    nights,
    rooms,
    guests,
    baseAccommodationCost,
    discountPercent,
    discountAmount,
    discountedAccommodationCost,
    taxRate,
    taxes,
    serviceFeeRate,
    serviceFee,
    cleaningFee,
    totalCost,
    effectiveNightlyRate,
  };
}

/**
 * Calculates a comprehensive value score for a hotel based on:
 * - Guest rating (weight 65%)
 * - Nightly rate affordability relative to market (weight 35%)
 * Score scale: 0 - 100
 */
export function calculateValueScore(
  pricePerNight: number,
  rating: number = 4.5,
  reviewCount: number = 50
): number {
  const normalizedRating = Math.min(5, Math.max(1, rating));
  // Baseline price standard 100
  const priceFactor = 100 / Math.max(50, pricePerNight);
  const confidenceMultiplier = Math.min(1.1, 0.9 + Math.log10(Math.max(10, reviewCount)) * 0.05);

  const rawScore = (normalizedRating * 15 + priceFactor * 25) * confidenceMultiplier;
  return Math.min(99.9, Math.max(10, Math.round(rawScore * 10) / 10));
}

/**
 * Compares two hotels and generates difference metrics and explanation text.
 */
export function compareTwoHotels(
  hotelA: CalculatedHotelStay,
  hotelB: CalculatedHotelStay,
  currencySymbol: string = "₹"
): PairwiseComparison {
  const costA = hotelA.breakdown.totalCost;
  const costB = hotelB.breakdown.totalCost;
  const diff = Math.abs(costA - costB);
  const nightlyDiff = Math.abs(hotelA.price - hotelB.price);

  let cheaperHotelId = hotelA.id;
  let cheaperName = hotelA.title;
  let pricierName = hotelB.title;
  let cheaperCost = costA;
  let pricierCost = costB;

  if (costB < costA) {
    cheaperHotelId = hotelB.id;
    cheaperName = hotelB.title;
    pricierName = hotelA.title;
    cheaperCost = costB;
    pricierCost = costA;
  }

  const percentageDifference = pricierCost > 0 
    ? Math.round((diff / pricierCost) * 100) 
    : 0;

  const summaryText = diff === 0
    ? `${hotelA.title} and ${hotelB.title} have the exact same total estimated cost of ${currencySymbol}${costA.toLocaleString()}.`
    : `${cheaperName} is ${currencySymbol}${diff.toLocaleString()} cheaper than ${pricierName} for your stay (${percentageDifference}% savings).`;

  return {
    hotelA,
    hotelB,
    cheaperHotelId,
    priceDifference: diff,
    nightlyDifference: nightlyDiff,
    percentageDifference,
    summaryText,
  };
}

/**
 * Runs full comparison over a list of hotels given stay search parameters.
 */
export function analyzeAndCompareHotels(
  hotels: HotelData[],
  params: ComparisonSearchParams,
  sortBy: "lowest-total" | "highest-rating" | "best-value" | "lowest-nightly" = "lowest-total"
): {
  hotels: CalculatedHotelStay[];
  summary: ComparisonSummary;
} {
  const nights = calculateStayNights(params.checkIn, params.checkOut);
  const rooms = Math.max(1, params.rooms || 1);
  const guests = Math.max(1, params.guests || 2);

  // 1. Calculate price breakdown and value score for every hotel
  const calculatedHotels: CalculatedHotelStay[] = hotels.map((hotel) => {
    const breakdown = calculateHotelStayCost({
      pricePerNight: hotel.price,
      nights,
      rooms,
      guests,
      taxRate: params.taxRate,
      serviceFeeRate: params.serviceFeeRate,
      cleaningFeePerRoom: params.cleaningFeePerRoom,
    });

    const valueScore = calculateValueScore(
      hotel.price,
      hotel.rating || 4.5,
      hotel.reviewCount || 40
    );

    return {
      ...hotel,
      breakdown,
      valueScore,
    };
  });

  if (calculatedHotels.length === 0) {
    return {
      hotels: [],
      summary: {
        cheapestHotel: null,
        bestRatedHotel: null,
        bestValueHotel: null,
        lowestTotalCost: 0,
        highestTotalCost: 0,
        maxPriceDifference: 0,
        averageTotalCost: 0,
        totalHotelsCount: 0,
      },
    };
  }

  // 2. Identify Cheapest Hotel
  let cheapestHotel = calculatedHotels[0];
  let highestCost = calculatedHotels[0].breakdown.totalCost;
  let bestRatedHotel = calculatedHotels[0];
  let bestValueHotel = calculatedHotels[0];
  let sumCost = 0;

  for (const h of calculatedHotels) {
    sumCost += h.breakdown.totalCost;

    if (h.breakdown.totalCost < cheapestHotel.breakdown.totalCost) {
      cheapestHotel = h;
    }
    if (h.breakdown.totalCost > highestCost) {
      highestCost = h.breakdown.totalCost;
    }
    if ((h.rating || 0) > (bestRatedHotel.rating || 0)) {
      bestRatedHotel = h;
    }
    if (h.valueScore > bestValueHotel.valueScore) {
      bestValueHotel = h;
    }
  }

  const lowestTotalCost = cheapestHotel.breakdown.totalCost;
  const maxPriceDifference = highestCost - lowestTotalCost;
  const averageTotalCost = Math.round(sumCost / calculatedHotels.length);

  // 3. Attach comparison badges and relative differences
  const enrichedHotels = calculatedHotels.map((h) => {
    const isCheapest = h.id === cheapestHotel.id;
    const isBestRated = h.id === bestRatedHotel.id;
    const isBestValue = h.id === bestValueHotel.id;
    const priceDiffFromCheapest = h.breakdown.totalCost - lowestTotalCost;
    const savingsVsCheapestPercent = h.breakdown.totalCost > 0
      ? Math.round((priceDiffFromCheapest / h.breakdown.totalCost) * 100)
      : 0;

    return {
      ...h,
      isCheapest,
      isBestRated,
      isBestValue,
      priceDiffFromCheapest,
      savingsVsCheapestPercent,
    };
  });

  // 4. Sort hotels according to selected criteria
  enrichedHotels.sort((a, b) => {
    switch (sortBy) {
      case "lowest-total":
        return a.breakdown.totalCost - b.breakdown.totalCost;
      case "highest-rating":
        return (b.rating || 0) - (a.rating || 0);
      case "best-value":
        return b.valueScore - a.valueScore;
      case "lowest-nightly":
        return a.price - b.price;
      default:
        return a.breakdown.totalCost - b.breakdown.totalCost;
    }
  });

  return {
    hotels: enrichedHotels,
    summary: {
      cheapestHotel,
      bestRatedHotel,
      bestValueHotel,
      lowestTotalCost,
      highestTotalCost: highestCost,
      maxPriceDifference,
      averageTotalCost,
      totalHotelsCount: enrichedHotels.length,
    },
  };
}
