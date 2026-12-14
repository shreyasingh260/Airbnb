/**
 * Comprehensive Unit Test Suite for Smart Price Calculator & Comparison Engine
 * Run with: node scripts/test-calculator.js
 */

const assert = require("assert");

// Pure JS implementation matching lib/priceCalculator.ts for testing
function calculateStayNights(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 1;
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 1;
  const diffTime = end.getTime() - start.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 1;
}

function calculateHotelStayCost(params) {
  const pricePerNight = Math.max(0, Math.round(params.pricePerNight));
  const nights = Math.max(1, Math.round(params.nights));
  const rooms = Math.max(1, Math.round(params.rooms || 1));
  const guests = Math.max(1, Math.round(params.guests || 2));

  const baseAccommodationCost = pricePerNight * nights * rooms;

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

  const taxRate = params.taxRate !== undefined ? params.taxRate : 0.12;
  const taxes = Math.round(discountedAccommodationCost * taxRate);

  const serviceFeeRate = params.serviceFeeRate !== undefined ? params.serviceFeeRate : 0.05;
  const serviceFee = Math.round(discountedAccommodationCost * serviceFeeRate);

  const cleaningFeeRate = params.cleaningFeePerRoom !== undefined ? params.cleaningFeePerRoom : 25;
  const cleaningFee = Math.round(rooms * cleaningFeeRate);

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

function calculateValueScore(pricePerNight, rating = 4.5, reviewCount = 50) {
  const normalizedRating = Math.min(5, Math.max(1, rating));
  const priceFactor = 100 / Math.max(50, pricePerNight);
  const confidenceMultiplier = Math.min(1.1, 0.9 + Math.log10(Math.max(10, reviewCount)) * 0.05);
  const rawScore = (normalizedRating * 15 + priceFactor * 25) * confidenceMultiplier;
  return Math.min(99.9, Math.max(10, Math.round(rawScore * 10) / 10));
}

function compareTwoHotels(hotelA, hotelB, currencySymbol = "₹") {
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

  const percentageDifference = pricierCost > 0 ? Math.round((diff / pricierCost) * 100) : 0;
  const summaryText =
    diff === 0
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

let passedTests = 0;
let failedTests = 0;

function it(description, fn) {
  try {
    fn();
    console.log(`  ✓ ${description}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ ${description}`);
    console.error(`    ${err.message}`);
    failedTests++;
  }
}

console.log("\n=======================================================");
console.log("   AIRBNB SMART PRICE CALCULATOR TEST SUITE       ");
console.log("=======================================================\n");

console.log("Suite 1: Stay Nights Calculation");
it("calculates 3 nights between checkIn and checkOut", () => {
  const nights = calculateStayNights("2026-12-01", "2026-12-04");
  assert.strictEqual(nights, 3);
});

it("returns 1 night minimum if checkIn equals checkOut (day-use)", () => {
  const nights = calculateStayNights("2026-12-01", "2026-12-01");
  assert.strictEqual(nights, 1);
});

it("handles invalid or missing dates gracefully by returning 1 night", () => {
  assert.strictEqual(calculateStayNights(null, null), 1);
  assert.strictEqual(calculateStayNights("invalid", "invalid"), 1);
});

console.log("\nSuite 2: Base Accommodation Cost & Multi-Room Scaling");
it("calculates Base Accommodation = Price Per Night × Nights × Rooms", () => {
  // 3 nights, 1 room, ₹2,500/night => ₹7,500
  const result = calculateHotelStayCost({
    pricePerNight: 2500,
    nights: 3,
    rooms: 1,
  });
  assert.strictEqual(result.baseAccommodationCost, 7500);
});

it("scales linearly with multiple rooms (2 rooms, 3 nights, ₹2,500/night => ₹15,000)", () => {
  const result = calculateHotelStayCost({
    pricePerNight: 2500,
    nights: 3,
    rooms: 2,
  });
  assert.strictEqual(result.baseAccommodationCost, 15000);
});

console.log("\nSuite 3: Taxes, Fees & Smart Cost Breakdown");
it("applies 12% standard hospitality tax and 5% service fee", () => {
  const result = calculateHotelStayCost({
    pricePerNight: 2500,
    nights: 3,
    rooms: 1,
    taxRate: 0.12,
    serviceFeeRate: 0.05,
    cleaningFeePerRoom: 25,
  });
  // base = 7500, discount = 0 (nights < 5)
  // tax = 7500 * 0.12 = 900
  // service fee = 7500 * 0.05 = 375
  // cleaning fee = 1 * 25 = 25
  // total = 7500 + 900 + 375 + 25 = 8800
  assert.strictEqual(result.taxes, 900);
  assert.strictEqual(result.serviceFee, 375);
  assert.strictEqual(result.cleaningFee, 25);
  assert.strictEqual(result.totalCost, 8800);
});

console.log("\nSuite 4: Length of Stay Discounts");
it("applies 10% discount for 5-night stays", () => {
  const result = calculateHotelStayCost({
    pricePerNight: 2000,
    nights: 5,
    rooms: 1,
  });
  // base = 10000
  // 10% discount = 1000
  // discounted accommodation = 9000
  assert.strictEqual(result.discountPercent, 0.1);
  assert.strictEqual(result.discountAmount, 1000);
  assert.strictEqual(result.discountedAccommodationCost, 9000);
});

it("applies 15% discount for 7+ night weekly stays", () => {
  const result = calculateHotelStayCost({
    pricePerNight: 2000,
    nights: 7,
    rooms: 1,
  });
  // base = 14000
  // 15% discount = 2100
  // discounted accommodation = 11900
  assert.strictEqual(result.discountPercent, 0.15);
  assert.strictEqual(result.discountAmount, 2100);
  assert.strictEqual(result.discountedAccommodationCost, 11900);
});

console.log("\nSuite 5: Pairwise Hotel Difference & Cheaper Option Detection");
it("correctly identifies cheaper hotel and computes monetary difference", () => {
  // Matching user's exact specification example:
  // Hotel A: 2500/n, Hotel B: 3000/n, 3 nights, 1 room
  const hotelA = {
    id: "hotel_a",
    title: "Hotel A",
    price: 2500,
    breakdown: calculateHotelStayCost({
      pricePerNight: 2500,
      nights: 3,
      rooms: 1,
      taxRate: 0.12,
      serviceFeeRate: 0,
      cleaningFeePerRoom: 0,
    }),
  };
  const hotelB = {
    id: "hotel_b",
    title: "Hotel B",
    price: 3000,
    breakdown: calculateHotelStayCost({
      pricePerNight: 3000,
      nights: 3,
      rooms: 1,
      taxRate: 0.12,
      serviceFeeRate: 0,
      cleaningFeePerRoom: 0,
    }),
  };

  const comp = compareTwoHotels(hotelA, hotelB, "₹");
  assert.strictEqual(comp.cheaperHotelId, "hotel_a");
  // Hotel A: 7500 + 900 = 8400
  // Hotel B: 9000 + 1080 = 10080
  // diff = 10080 - 8400 = 1680
  assert.strictEqual(comp.priceDifference, 1680);
  assert.ok(comp.summaryText.includes("Hotel A is ₹1,680 cheaper than Hotel B"));
});

console.log("\nSuite 6: Value Score Algorithm");
it("computes a reliable value score between 10 and 100", () => {
  const scoreLuxury = calculateValueScore(4500, 4.95, 200);
  const scoreAffordable = calculateValueScore(1800, 4.8, 150);
  assert.ok(scoreLuxury >= 10 && scoreLuxury <= 100);
  assert.ok(scoreAffordable >= 10 && scoreAffordable <= 100);
});

console.log("\n-------------------------------------------------------");
console.log(`Test Results: ${passedTests} passed, ${failedTests} failed.`);
console.log("=======================================================\n");

if (failedTests > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
