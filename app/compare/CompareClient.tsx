"use client";

import React, { useState, useMemo, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Container from "@/components/Container";
import { SafeUser } from "@/types";
import {
  HotelData,
  analyzeAndCompareHotels,
  compareTwoHotels,
  calculateStayNights,
  CalculatedHotelStay,
} from "@/lib/priceCalculator";

import {
  BsStarFill,
  BsShieldCheck,
  BsCheckCircleFill,
  BsInfoCircle,
  BsArrowLeftRight,
  BsBuildings,
  BsChevronDown,
  BsChevronUp,
} from "react-icons/bs";
import {
  HiOutlineSparkles,
  HiOutlineCalendar,
  HiOutlineUserGroup,
  HiOutlineOfficeBuilding,
} from "react-icons/hi";
import { IoBedOutline } from "react-icons/io5";
import { BiSearch, BiReset, BiCheck } from "react-icons/bi";
import { MdOutlineLocalOffer, MdCompareArrows } from "react-icons/md";

interface CompareClientProps {
  currentUser?: SafeUser | null;
  initialHotels: HotelData[];
  initialSearchParams: {
    destination?: string;
    checkIn?: string;
    checkOut?: string;
    guests: number;
    rooms: number;
    sortBy: "lowest-total" | "highest-rating" | "best-value" | "lowest-nightly";
  };
}

const DESTINATION_SUGGESTIONS = [
  "All",
  "Goa",
  "Mumbai",
  "Jaipur",
  "Paris",
  "Bali",
  "New York",
  "Tokyo",
  "Dubai",
];

export default function CompareClient({
  currentUser,
  initialHotels,
  initialSearchParams,
}: CompareClientProps) {
  const router = useRouter();

  // Search & Stay State
  const [destination, setDestination] = useState<string>(
    initialSearchParams.destination || ""
  );

  // Default check-in tomorrow, check-out in 4 days (3 nights)
  const defaultDates = useMemo(() => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const checkout = new Date(today);
    checkout.setDate(today.getDate() + 4);

    const toDateStr = (d: Date) => d.toISOString().split("T")[0];

    return {
      checkIn: initialSearchParams.checkIn || toDateStr(tomorrow),
      checkOut: initialSearchParams.checkOut || toDateStr(checkout),
    };
  }, [initialSearchParams.checkIn, initialSearchParams.checkOut]);

  const [checkIn, setCheckIn] = useState<string>(defaultDates.checkIn);
  const [checkOut, setCheckOut] = useState<string>(defaultDates.checkOut);
  const [guests, setGuests] = useState<number>(initialSearchParams.guests || 2);
  const [rooms, setRooms] = useState<number>(initialSearchParams.rooms || 1);
  const [currency, setCurrency] = useState<"₹" | "$" | "€">("₹");
  const [sortBy, setSortBy] = useState<
    "lowest-total" | "highest-rating" | "best-value" | "lowest-nightly"
  >(initialSearchParams.sortBy || "lowest-total");

  // Selected Hotels State (Set of IDs for comparison)
  const [selectedIds, setSelectedIds] = useState<string[]>(
    initialHotels.map((h) => h.id)
  );

  // View Mode: Cards vs Matrix Table
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  // Expanded breakdowns for individual hotel cards
  const [expandedBreakdownIds, setExpandedBreakdownIds] = useState<
    Record<string, boolean>
  >({});

  // Pairwise Calculator Selection
  const [pairAId, setPairAId] = useState<string>(
    initialHotels[0]?.id || ""
  );
  const [pairBId, setPairBId] = useState<string>(
    initialHotels[1]?.id || ""
  );

  // Calculate stay duration
  const stayNights = useMemo(() => {
    return calculateStayNights(checkIn, checkOut);
  }, [checkIn, checkOut]);

  // Currency multiplier (default is 1 for INR as base sample, standard display)
  const currencyMultiplier = useMemo(() => {
    if (currency === "$") return 0.012; // 1 INR ~ 0.012 USD
    if (currency === "€") return 0.011; // 1 INR ~ 0.011 EUR
    return 1;
  }, [currency]);

  const formatPrice = useCallback(
    (amount: number) => {
      const converted = Math.round(amount * currencyMultiplier);
      return `${currency}${converted.toLocaleString()}`;
    },
    [currency, currencyMultiplier]
  );

  // Filter Hotels based on Destination search and Guest/Room requirements
  const filteredHotels = useMemo(() => {
    return initialHotels.filter((hotel) => {
      // Destination filter
      if (destination && destination.trim() !== "" && destination !== "All") {
        const q = destination.toLowerCase().trim();
        const inCity = hotel.cityName?.toLowerCase().includes(q);
        const inTitle = hotel.title.toLowerCase().includes(q);
        const inDesc = hotel.description?.toLowerCase().includes(q);
        const inLoc = hotel.locationValue.toLowerCase().includes(q);
        if (!inCity && !inTitle && !inDesc && !inLoc) return false;
      }

      // Guest filter
      if (guests > 0 && hotel.guestCount < guests) {
        return false;
      }

      return true;
    });
  }, [initialHotels, destination, guests]);

  // Selected hotels from filtered set
  const activeHotels = useMemo(() => {
    return filteredHotels.filter((h) => selectedIds.includes(h.id));
  }, [filteredHotels, selectedIds]);

  // Run Smart Price Comparison Engine
  const comparisonResult = useMemo(() => {
    const listToCompare = activeHotels.length > 0 ? activeHotels : filteredHotels;
    return analyzeAndCompareHotels(
      listToCompare,
      {
        checkIn,
        checkOut,
        guests,
        rooms,
      },
      sortBy
    );
  }, [activeHotels, filteredHotels, checkIn, checkOut, guests, rooms, sortBy]);

  const { hotels: comparedHotels, summary } = comparisonResult;

  // Toggle hotel selection in comparison
  const toggleHotelSelection = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev; // Keep at least one
        return prev.filter((item) => item !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const selectAllHotels = () => {
    setSelectedIds(filteredHotels.map((h) => h.id));
  };

  const toggleBreakdown = (id: string) => {
    setExpandedBreakdownIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Pairwise Head-to-Head Comparison
  const pairwiseComparison = useMemo(() => {
    const hotelA = comparedHotels.find((h) => h.id === pairAId) || comparedHotels[0];
    const hotelB =
      comparedHotels.find((h) => h.id === pairBId && h.id !== hotelA?.id) ||
      comparedHotels[1] ||
      comparedHotels[0];

    if (!hotelA || !hotelB) return null;
    return compareTwoHotels(hotelA, hotelB, currency);
  }, [comparedHotels, pairAId, pairBId, currency]);

  // Date handlers
  const handleCheckInChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newIn = e.target.value;
    setCheckIn(newIn);
    if (new Date(newIn) >= new Date(checkOut)) {
      const nextDay = new Date(newIn);
      nextDay.setDate(nextDay.getDate() + 1);
      setCheckOut(nextDay.toISOString().split("T")[0]);
    }
  };

  const handleCheckOutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newOut = e.target.value;
    if (new Date(newOut) > new Date(checkIn)) {
      setCheckOut(newOut);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-20">
      {/* Top Hero / Search Banner */}
      <div className="bg-gradient-to-r from-rose-600 via-rose-500 to-pink-600 text-white pt-8 pb-12 shadow-md">
        <Container>
          <div className="max-w-4xl mx-auto text-center space-y-3">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide uppercase">
              <MdCompareArrows className="text-lg" />
              Smart Hotel Price Comparison & Cost Calculator
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">
              Compare Stays. Calculate True Costs. Book Smarter.
            </h1>
            <p className="text-white/90 text-sm md:text-base max-w-2xl mx-auto font-light">
              Get full transparent cost breakdowns including nights, rooms, taxes, and service fees side-by-side to discover the cheapest and best value hotel for your trip.
            </p>
          </div>

          {/* Interactive Search Controls Card */}
          <div className="mt-8 bg-white rounded-2xl p-5 md:p-6 shadow-xl text-neutral-800 border border-neutral-100 max-w-5xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Destination */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                  <BsBuildings className="text-rose-500" /> Destination / City
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g. Goa, Paris, Mumbai..."
                    className="w-full bg-neutral-50 hover:bg-neutral-100 focus:bg-white text-sm font-semibold py-2.5 px-3 rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-rose-500 transition"
                  />
                  {destination && (
                    <button
                      onClick={() => setDestination("")}
                      className="absolute right-2.5 top-2.5 text-xs text-neutral-400 hover:text-neutral-700"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* Check-In */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                  <HiOutlineCalendar className="text-rose-500" /> Check-In
                </label>
                <input
                  type="date"
                  value={checkIn}
                  onChange={handleCheckInChange}
                  className="w-full bg-neutral-50 hover:bg-neutral-100 focus:bg-white text-sm font-semibold py-2.5 px-3 rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-rose-500 transition"
                />
              </div>

              {/* Check-Out */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                  <HiOutlineCalendar className="text-rose-500" /> Check-Out
                </label>
                <input
                  type="date"
                  value={checkOut}
                  min={checkIn}
                  onChange={handleCheckOutChange}
                  className="w-full bg-neutral-50 hover:bg-neutral-100 focus:bg-white text-sm font-semibold py-2.5 px-3 rounded-xl border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-rose-500 transition"
                />
              </div>

              {/* Guests */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                  <HiOutlineUserGroup className="text-rose-500" /> Guests
                </label>
                <div className="flex items-center justify-between bg-neutral-50 rounded-xl border border-neutral-200 px-3 py-1.5">
                  <button
                    onClick={() => setGuests((g) => Math.max(1, g - 1))}
                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-neutral-200 hover:bg-neutral-300 font-bold text-neutral-700 transition"
                  >
                    -
                  </button>
                  <span className="text-sm font-bold text-neutral-800">
                    {guests} {guests === 1 ? "Guest" : "Guests"}
                  </span>
                  <button
                    onClick={() => setGuests((g) => Math.min(10, g + 1))}
                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-rose-500 hover:bg-rose-600 font-bold text-white transition"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Rooms */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                  <IoBedOutline className="text-rose-500" /> Rooms
                </label>
                <div className="flex items-center justify-between bg-neutral-50 rounded-xl border border-neutral-200 px-3 py-1.5">
                  <button
                    onClick={() => setRooms((r) => Math.max(1, r - 1))}
                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-neutral-200 hover:bg-neutral-300 font-bold text-neutral-700 transition"
                  >
                    -
                  </button>
                  <span className="text-sm font-bold text-neutral-800">
                    {rooms} {rooms === 1 ? "Room" : "Rooms"}
                  </span>
                  <button
                    onClick={() => setRooms((r) => Math.min(6, r + 1))}
                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-rose-500 hover:bg-rose-600 font-bold text-white transition"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Destination Tags & Stay Meta */}
            <div className="mt-4 pt-4 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-neutral-400 font-semibold">Popular Destinations:</span>
                {DESTINATION_SUGGESTIONS.map((dest) => (
                  <button
                    key={dest}
                    onClick={() => setDestination(dest === "All" ? "" : dest)}
                    className={`px-2.5 py-1 rounded-full font-medium transition ${
                      (dest === "All" && !destination) ||
                      destination.toLowerCase() === dest.toLowerCase()
                        ? "bg-rose-500 text-white"
                        : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
                    }`}
                  >
                    {dest}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 bg-neutral-100 px-3 py-1 rounded-full text-neutral-700 font-semibold">
                  <span>Stay:</span>
                  <span className="text-rose-600 font-bold">
                    {stayNights} {stayNights === 1 ? "Night" : "Nights"}
                  </span>
                  <span>•</span>
                  <span>{rooms} {rooms === 1 ? "Room" : "Rooms"}</span>
                </div>

                {/* Currency Switcher */}
                <div className="flex items-center bg-neutral-100 rounded-full p-0.5 border border-neutral-200">
                  {(["₹", "$", "€"] as const).map((curr) => (
                    <button
                      key={curr}
                      onClick={() => setCurrency(curr)}
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold transition ${
                        currency === curr
                          ? "bg-rose-500 text-white shadow-sm"
                          : "text-neutral-600 hover:text-neutral-900"
                      }`}
                    >
                      {curr}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Container>
      </div>

      <Container>
        {/* Comparison Highlights Bar */}
        {summary.cheapestHotel && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Cheapest Hotel Card */}
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-500/30 rounded-2xl p-4 shadow-sm relative overflow-hidden">
              <div className="absolute top-2 right-2 bg-emerald-500 text-white text-[10px] uppercase tracking-wider font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <MdOutlineLocalOffer /> Cheapest Stay
              </div>
              <p className="text-xs font-semibold text-emerald-800 uppercase tracking-wide">
                Lowest Total Stay
              </p>
              <h3 className="font-bold text-neutral-800 text-sm mt-1 truncate">
                {summary.cheapestHotel.title}
              </h3>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-emerald-600">
                  {formatPrice(summary.lowestTotalCost)}
                </span>
                <span className="text-xs text-neutral-500">
                  ({formatPrice(summary.cheapestHotel.price)}/night)
                </span>
              </div>
              <p className="text-[11px] text-emerald-700 mt-1 font-medium">
                Save up to {formatPrice(summary.maxPriceDifference)} vs pricier options
              </p>
            </div>

            {/* Best Rated Hotel Card */}
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-500/30 rounded-2xl p-4 shadow-sm relative overflow-hidden">
              <div className="absolute top-2 right-2 bg-amber-500 text-white text-[10px] uppercase tracking-wider font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <BsStarFill className="text-xs" /> Top Rated
              </div>
              <p className="text-xs font-semibold text-amber-800 uppercase tracking-wide">
                Highest Guest Rating
              </p>
              <h3 className="font-bold text-neutral-800 text-sm mt-1 truncate">
                {summary.bestRatedHotel?.title}
              </h3>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-amber-600 flex items-center gap-1">
                  ★ {summary.bestRatedHotel?.rating}
                </span>
                <span className="text-xs text-neutral-500">
                  ({summary.bestRatedHotel?.reviewCount} reviews)
                </span>
              </div>
              <p className="text-[11px] text-amber-700 mt-1 font-medium">
                Total: {formatPrice(summary.bestRatedHotel?.breakdown.totalCost || 0)}
              </p>
            </div>

            {/* Best Value Hotel Card */}
            <div className="bg-gradient-to-br from-indigo-50 to-blue-50 border-2 border-indigo-500/30 rounded-2xl p-4 shadow-sm relative overflow-hidden">
              <div className="absolute top-2 right-2 bg-indigo-600 text-white text-[10px] uppercase tracking-wider font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <HiOutlineSparkles /> Best Value
              </div>
              <p className="text-xs font-semibold text-indigo-800 uppercase tracking-wide">
                Optimal Rating & Cost
              </p>
              <h3 className="font-bold text-neutral-800 text-sm mt-1 truncate">
                {summary.bestValueHotel?.title}
              </h3>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-indigo-600">
                  Score {summary.bestValueHotel?.valueScore}
                </span>
                <span className="text-xs text-neutral-500">/ 100 index</span>
              </div>
              <p className="text-[11px] text-indigo-700 mt-1 font-medium">
                Total: {formatPrice(summary.bestValueHotel?.breakdown.totalCost || 0)}
              </p>
            </div>

            {/* Price Spread Overview */}
            <div className="bg-white border border-neutral-200 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wide">
                  Market Price Range
                </p>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-sm font-bold text-neutral-700">
                    {formatPrice(summary.lowestTotalCost)}
                  </span>
                  <span className="text-xs text-neutral-400">to</span>
                  <span className="text-sm font-bold text-neutral-700">
                    {formatPrice(summary.highestTotalCost)}
                  </span>
                </div>
                <div className="w-full bg-neutral-100 rounded-full h-2 mt-2 overflow-hidden">
                  <div className="bg-rose-500 h-2 rounded-full w-full" />
                </div>
              </div>
              <div className="text-xs text-neutral-600 font-medium pt-2 border-t border-neutral-100">
                Max Potential Savings:{" "}
                <span className="text-emerald-600 font-extrabold">
                  {formatPrice(summary.maxPriceDifference)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Comparison Toolbar: Sort, View Toggle, Filter Counters */}
        <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
              Sort by:
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: "lowest-total", label: "Lowest Total Price" },
                { id: "highest-rating", label: "Highest Rating" },
                { id: "best-value", label: "Best Value" },
                { id: "lowest-nightly", label: "Lowest Price/Night" },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSortBy(s.id as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    sortBy === s.id
                      ? "bg-rose-500 text-white shadow-sm"
                      : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
            <span className="text-xs font-semibold text-neutral-500">
              Comparing {comparedHotels.length} of {filteredHotels.length} hotels
            </span>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-neutral-100 p-1 rounded-xl border border-neutral-200">
              <button
                onClick={() => setViewMode("cards")}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  viewMode === "cards"
                    ? "bg-white text-rose-600 shadow-sm"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                Cards View
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  viewMode === "table"
                    ? "bg-white text-rose-600 shadow-sm"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                Matrix Table
              </button>
            </div>
          </div>
        </div>

        {/* Checkbox Selector to Add/Remove Hotels */}
        <div className="mt-4 bg-white p-3 rounded-xl border border-neutral-200 text-xs flex flex-wrap items-center gap-2">
          <span className="font-bold text-neutral-700 mr-1">Hotels in Comparison:</span>
          {filteredHotels.map((hotel) => {
            const isSelected = selectedIds.includes(hotel.id);
            return (
              <button
                key={hotel.id}
                onClick={() => toggleHotelSelection(hotel.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border transition font-medium ${
                  isSelected
                    ? "bg-rose-50 border-rose-400 text-rose-700"
                    : "bg-neutral-50 border-neutral-200 text-neutral-400 hover:text-neutral-700 line-through"
                }`}
              >
                {isSelected ? <BiCheck className="text-rose-600 text-base" /> : "+"}
                {hotel.title.split(",")[0]}
              </button>
            );
          })}
          {selectedIds.length < filteredHotels.length && (
            <button
              onClick={selectAllHotels}
              className="ml-auto text-rose-600 font-bold hover:underline"
            >
              Select All
            </button>
          )}
        </div>

        {/* MAIN VIEW 1: Side-by-Side Comparison Cards */}
        {viewMode === "cards" && (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {comparedHotels.map((hotel) => {
              const b = hotel.breakdown;
              const isExpanded = !!expandedBreakdownIds[hotel.id];

              return (
                <div
                  key={hotel.id}
                  className={`bg-white rounded-3xl border transition shadow-sm hover:shadow-lg flex flex-col justify-between overflow-hidden relative ${
                    hotel.isCheapest
                      ? "border-emerald-500 ring-2 ring-emerald-500/20"
                      : "border-neutral-200"
                  }`}
                >
                  {/* Top Badges */}
                  <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5">
                    {hotel.isCheapest && (
                      <span className="bg-emerald-600 text-white text-[11px] font-extrabold uppercase tracking-wide px-3 py-1 rounded-full shadow-md flex items-center gap-1">
                        <MdOutlineLocalOffer /> Cheapest Stay
                      </span>
                    )}
                    {hotel.isBestValue && !hotel.isCheapest && (
                      <span className="bg-indigo-600 text-white text-[11px] font-extrabold uppercase tracking-wide px-3 py-1 rounded-full shadow-md flex items-center gap-1">
                        <HiOutlineSparkles /> Best Value
                      </span>
                    )}
                    {hotel.isBestRated && (
                      <span className="bg-amber-500 text-white text-[11px] font-extrabold uppercase tracking-wide px-3 py-1 rounded-full shadow-md flex items-center gap-1">
                        ★ Top Rated
                      </span>
                    )}
                  </div>

                  {/* Property Image */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-100">
                    <Image
                      fill
                      alt={hotel.title}
                      src={hotel.imageSrc}
                      className="object-cover group-hover:scale-105 transition duration-300"
                    />
                    <div className="absolute bottom-2 right-2 bg-neutral-900/80 backdrop-blur-sm text-white px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1">
                      <BsStarFill className="text-amber-400 text-xs" />
                      <span>{hotel.rating}</span>
                      <span className="text-neutral-400">({hotel.reviewCount})</span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs text-neutral-500">
                        <span className="font-medium">{hotel.cityName || hotel.locationValue}</span>
                        <span className="bg-neutral-100 px-2 py-0.5 rounded-md font-semibold text-neutral-700">
                          {hotel.category}
                        </span>
                      </div>
                      <h2 className="text-lg font-bold text-neutral-900 mt-1 line-clamp-1">
                        {hotel.title}
                      </h2>
                      <p className="text-xs text-neutral-500 line-clamp-2 mt-1">
                        {hotel.description}
                      </p>

                      {/* Specs */}
                      <div className="mt-3 flex items-center gap-4 text-xs text-neutral-600 py-2 border-y border-neutral-100">
                        <span className="flex items-center gap-1 font-medium">
                          <IoBedOutline className="text-rose-500" /> {hotel.roomCount} Rooms
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1 font-medium">
                          <HiOutlineUserGroup className="text-rose-500" /> Up to {hotel.guestCount} Guests
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1 font-medium">
                          ★ {hotel.starRating}-Star
                        </span>
                      </div>
                    </div>

                    {/* Price & Smart Cost Calculation */}
                    <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100 space-y-3">
                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="text-xs text-neutral-500">Rate / Night</span>
                          <div className="text-xl font-bold text-neutral-800">
                            {formatPrice(hotel.price)}
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-xs font-semibold text-rose-600 uppercase tracking-wide">
                            Total Stay Cost
                          </span>
                          <div className="text-2xl font-black text-rose-600">
                            {formatPrice(b.totalCost)}
                          </div>
                          <span className="text-[11px] text-neutral-500">
                            For {b.nights} {b.nights === 1 ? "night" : "nights"}, {b.rooms} {b.rooms === 1 ? "room" : "rooms"}
                          </span>
                        </div>
                      </div>

                      {/* Difference vs Cheapest */}
                      {!hotel.isCheapest && (
                        <div className="text-xs bg-amber-50 text-amber-800 px-3 py-1.5 rounded-xl font-semibold flex items-center justify-between">
                          <span>Difference vs Cheapest:</span>
                          <span className="font-bold">
                            +{formatPrice(hotel.priceDiffFromCheapest || 0)} (+{hotel.savingsVsCheapestPercent}%)
                          </span>
                        </div>
                      )}
                      {hotel.isCheapest && (
                        <div className="text-xs bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-xl font-bold flex items-center gap-1">
                          <BsCheckCircleFill className="text-emerald-600" />
                          <span>Cheapest choice! Guaranteed best rate for this search.</span>
                        </div>
                      )}

                      {/* Collapsible Detailed Price Breakdown */}
                      <button
                        onClick={() => toggleBreakdown(hotel.id)}
                        className="w-full pt-1 text-xs text-neutral-600 font-semibold flex items-center justify-between hover:text-rose-600 transition"
                      >
                        <span>{isExpanded ? "Hide Price Breakdown" : "View Smart Cost Breakdown"}</span>
                        {isExpanded ? <BsChevronUp /> : <BsChevronDown />}
                      </button>

                      {isExpanded && (
                        <div className="pt-2 border-t border-neutral-200 text-xs space-y-1.5 text-neutral-600">
                          <div className="flex justify-between">
                            <span>
                              Base Accommodation ({formatPrice(b.pricePerNight)} × {b.nights}n × {b.rooms}r):
                            </span>
                            <span className="font-medium text-neutral-800">
                              {formatPrice(b.baseAccommodationCost)}
                            </span>
                          </div>

                          {b.discountAmount > 0 && (
                            <div className="flex justify-between text-emerald-600 font-semibold">
                              <span>Length-of-Stay Discount ({Math.round(b.discountPercent * 100)}% off):</span>
                              <span>-{formatPrice(b.discountAmount)}</span>
                            </div>
                          )}

                          <div className="flex justify-between">
                            <span>Hospitality Tax & GST (12%):</span>
                            <span className="font-medium text-neutral-800">
                              {formatPrice(b.taxes)}
                            </span>
                          </div>

                          <div className="flex justify-between">
                            <span>Booking & Service Fee (5%):</span>
                            <span className="font-medium text-neutral-800">
                              {formatPrice(b.serviceFee)}
                            </span>
                          </div>

                          <div className="flex justify-between">
                            <span>Cleaning & Facilities:</span>
                            <span className="font-medium text-neutral-800">
                              {formatPrice(b.cleaningFee)}
                            </span>
                          </div>

                          <div className="flex justify-between pt-1 border-t border-neutral-200 font-bold text-neutral-900 text-sm">
                            <span>Total Estimated Booking:</span>
                            <span className="text-rose-600">{formatPrice(b.totalCost)}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Cancellation & Amenities */}
                    <div className="space-y-2">
                      <div className="text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5">
                        <BsShieldCheck className="text-emerald-600 flex-shrink-0" />
                        <span className="truncate">{hotel.cancellationPolicy}</span>
                      </div>

                      {hotel.amenities && (
                        <div className="flex flex-wrap gap-1">
                          {hotel.amenities.slice(0, 3).map((amenity, i) => (
                            <span
                              key={i}
                              className="text-[10px] bg-neutral-100 text-neutral-600 px-2 py-0.5 rounded font-medium"
                            >
                              {amenity}
                            </span>
                          ))}
                          {hotel.amenities.length > 3 && (
                            <span className="text-[10px] text-neutral-400 px-1 py-0.5">
                              +{hotel.amenities.length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Action CTAs */}
                    <div className="pt-2 flex items-center gap-2">
                      <Link
                        href={`/listings/${hotel.id}`}
                        className="flex-1 py-2.5 px-3 rounded-xl border border-neutral-300 hover:border-neutral-800 text-neutral-800 text-xs font-bold text-center transition"
                      >
                        Property Details
                      </Link>
                      <Link
                        href={`/listings/${hotel.id}?startDate=${checkIn}&endDate=${checkOut}&guests=${guests}&rooms=${rooms}`}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold text-center transition shadow-sm"
                      >
                        Book Stay
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* MAIN VIEW 2: Comparison Matrix Table */}
        {viewMode === "table" && (
          <div className="mt-6 bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200">
                  <th className="p-4 font-bold text-neutral-500 uppercase tracking-wider min-w-[180px]">
                    Hotel / Property
                  </th>
                  {comparedHotels.map((h) => (
                    <th key={h.id} className="p-4 min-w-[220px]">
                      <div className="flex items-center gap-2">
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-neutral-200 flex-shrink-0">
                          <Image fill src={h.imageSrc} alt={h.title} className="object-cover" />
                        </div>
                        <div>
                          <div className="font-bold text-neutral-900 line-clamp-1">{h.title}</div>
                          <div className="text-neutral-500 text-[11px]">{h.cityName}</div>
                          {h.isCheapest && (
                            <span className="text-[10px] bg-emerald-500 text-white font-extrabold px-1.5 py-0.5 rounded">
                              Cheapest
                            </span>
                          )}
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {/* Total Stay Cost */}
                <tr className="bg-rose-50/50">
                  <td className="p-4 font-bold text-rose-700">Total Stay Cost ({stayNights}n × {rooms}r)</td>
                  {comparedHotels.map((h) => (
                    <td key={h.id} className="p-4">
                      <div className="text-lg font-extrabold text-rose-600">
                        {formatPrice(h.breakdown.totalCost)}
                      </div>
                      <span className="text-[10px] text-neutral-500">Taxes & fees included</span>
                    </td>
                  ))}
                </tr>

                {/* Price Difference vs Cheapest */}
                <tr>
                  <td className="p-4 font-semibold text-neutral-600">Difference vs Cheapest</td>
                  {comparedHotels.map((h) => (
                    <td key={h.id} className="p-4">
                      {h.isCheapest ? (
                        <span className="text-emerald-600 font-extrabold">★ Baseline Cheapest</span>
                      ) : (
                        <span className="text-amber-700 font-bold">
                          +{formatPrice(h.priceDiffFromCheapest || 0)} (+{h.savingsVsCheapestPercent}%)
                        </span>
                      )}
                    </td>
                  ))}
                </tr>

                {/* Nightly Base Rate */}
                <tr>
                  <td className="p-4 font-semibold text-neutral-600">Price Per Night</td>
                  {comparedHotels.map((h) => (
                    <td key={h.id} className="p-4 font-bold text-neutral-800">
                      {formatPrice(h.price)}
                    </td>
                  ))}
                </tr>

                {/* Value Score */}
                <tr>
                  <td className="p-4 font-semibold text-neutral-600">Smart Value Score</td>
                  {comparedHotels.map((h) => (
                    <td key={h.id} className="p-4">
                      <span className="bg-indigo-50 text-indigo-700 font-extrabold px-2.5 py-1 rounded-md">
                        {h.valueScore} / 100
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Rating & Reviews */}
                <tr>
                  <td className="p-4 font-semibold text-neutral-600">Guest Rating</td>
                  {comparedHotels.map((h) => (
                    <td key={h.id} className="p-4">
                      <span className="font-bold text-neutral-800">★ {h.rating}</span>{" "}
                      <span className="text-neutral-500">({h.reviewCount} reviews)</span>
                    </td>
                  ))}
                </tr>

                {/* Taxes & Fees */}
                <tr>
                  <td className="p-4 font-semibold text-neutral-600">Taxes & Service Fees</td>
                  {comparedHotels.map((h) => (
                    <td key={h.id} className="p-4 text-neutral-600">
                      {formatPrice(h.breakdown.taxes + h.breakdown.serviceFee + h.breakdown.cleaningFee)}
                    </td>
                  ))}
                </tr>

                {/* Capacity */}
                <tr>
                  <td className="p-4 font-semibold text-neutral-600">Capacity & Rooms</td>
                  {comparedHotels.map((h) => (
                    <td key={h.id} className="p-4 text-neutral-700">
                      {h.roomCount} Rooms • Up to {h.guestCount} Guests
                    </td>
                  ))}
                </tr>

                {/* Cancellation Policy */}
                <tr>
                  <td className="p-4 font-semibold text-neutral-600">Cancellation Policy</td>
                  {comparedHotels.map((h) => (
                    <td key={h.id} className="p-4 text-emerald-700 font-medium">
                      {h.cancellationPolicy}
                    </td>
                  ))}
                </tr>

                {/* Actions */}
                <tr className="bg-neutral-50">
                  <td className="p-4 font-bold text-neutral-700">Action</td>
                  {comparedHotels.map((h) => (
                    <td key={h.id} className="p-4">
                      <Link
                        href={`/listings/${h.id}?startDate=${checkIn}&endDate=${checkOut}&guests=${guests}&rooms=${rooms}`}
                        className="inline-block w-full py-2 px-3 bg-rose-500 hover:bg-rose-600 text-white font-bold text-center rounded-xl transition"
                      >
                        Book Now
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* SECTION 3: Direct Head-to-Head Pairwise Calculator Widget */}
        {pairwiseComparison && (
          <div className="mt-12 bg-white rounded-3xl p-6 md:p-8 border border-neutral-200 shadow-md">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-neutral-100">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
                  Interactive Calculator
                </span>
                <h3 className="text-2xl font-black text-neutral-900 mt-1 flex items-center gap-2">
                  <BsArrowLeftRight className="text-rose-500" /> Compare Any Two Hotels Head-to-Head
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Select two properties to inspect the exact monetary difference for your specified stay.
                </p>
              </div>

              {/* Pair Selectors */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-neutral-600">Hotel A:</span>
                  <select
                    value={pairwiseComparison.hotelA.id}
                    onChange={(e) => setPairAId(e.target.value)}
                    className="bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs font-bold text-neutral-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    {comparedHotels.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.title} ({formatPrice(h.price)}/n)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-neutral-600">Hotel B:</span>
                  <select
                    value={pairwiseComparison.hotelB.id}
                    onChange={(e) => setPairBId(e.target.value)}
                    className="bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs font-bold text-neutral-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    {comparedHotels.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.title} ({formatPrice(h.price)}/n)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Direct Side-by-Side Breakdown Card */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              {[pairwiseComparison.hotelA, pairwiseComparison.hotelB].map((hotel, idx) => {
                const isCheaper = hotel.id === pairwiseComparison.cheaperHotelId;
                const b = hotel.breakdown;

                return (
                  <div
                    key={hotel.id}
                    className={`rounded-2xl p-5 border transition ${
                      isCheaper
                        ? "bg-emerald-50/40 border-emerald-400 ring-1 ring-emerald-400/20"
                        : "bg-neutral-50/60 border-neutral-200"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-neutral-500">
                        Option {idx === 0 ? "A" : "B"}
                      </span>
                      {isCheaper && (
                        <span className="bg-emerald-600 text-white text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full">
                          Cheaper Choice
                        </span>
                      )}
                    </div>

                    <h4 className="text-base font-bold text-neutral-900 mt-2 truncate">
                      {hotel.title}
                    </h4>
                    <p className="text-xs text-neutral-500">{hotel.cityName || hotel.locationValue}</p>

                    <div className="mt-4 pt-3 border-t border-neutral-200/70 text-xs space-y-2">
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Price Per Night:</span>
                        <span className="font-bold text-neutral-800">{formatPrice(hotel.price)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">
                          Accommodation ({b.nights}n × {b.rooms}r):
                        </span>
                        <span className="font-semibold text-neutral-800">
                          {formatPrice(b.baseAccommodationCost)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Taxes & Fees:</span>
                        <span className="font-semibold text-neutral-800">
                          {formatPrice(b.taxes + b.serviceFee + b.cleaningFee)}
                        </span>
                      </div>
                      <div className="flex justify-between text-base font-black text-rose-600 pt-2 border-t border-neutral-200">
                        <span>Total Stay:</span>
                        <span>{formatPrice(b.totalCost)}</span>
                      </div>
                    </div>

                    <div className="mt-5">
                      <Link
                        href={`/listings/${hotel.id}?startDate=${checkIn}&endDate=${checkOut}&guests=${guests}&rooms=${rooms}`}
                        className={`block text-center py-2.5 rounded-xl font-bold text-xs transition ${
                          isCheaper
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                            : "bg-rose-500 hover:bg-rose-600 text-white"
                        }`}
                      >
                        Choose {hotel.title.split(",")[0]}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Difference Highlight Banner */}
            <div className="mt-6 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 text-emerald-900 text-xs md:text-sm font-semibold flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <BsCheckCircleFill className="text-emerald-600 text-lg flex-shrink-0" />
                <span>{pairwiseComparison.summaryText}</span>
              </div>
              <div className="text-right flex-shrink-0">
                <span className="text-xs text-neutral-500 block">Total Difference</span>
                <span className="text-base font-extrabold text-emerald-700">
                  {formatPrice(pairwiseComparison.priceDifference)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Empty State when zero hotels match */}
        {comparedHotels.length === 0 && (
          <div className="mt-12 bg-white rounded-3xl p-12 text-center border border-neutral-200 max-w-lg mx-auto space-y-4">
            <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto text-2xl">
              <BiSearch />
            </div>
            <h3 className="text-xl font-bold text-neutral-800">No matching hotels found</h3>
            <p className="text-xs text-neutral-500">
              We couldn&apos;t find any hotel properties matching your current destination and guest filters.
            </p>
            <button
              onClick={() => {
                setDestination("");
                setGuests(2);
                setRooms(1);
                selectAllHotels();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-rose-500 text-white rounded-xl text-xs font-bold hover:bg-rose-600 transition"
            >
              <BiReset /> Reset All Filters
            </button>
          </div>
        )}

        {/* Transparent Pricing & Data Accuracy Disclaimer */}
        <div className="mt-12 bg-neutral-100 rounded-2xl p-5 border border-neutral-200 text-neutral-500 text-xs space-y-1.5 flex items-start gap-3">
          <BsInfoCircle className="text-neutral-400 text-base mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-bold text-neutral-700">
              Data Accuracy & Cost Estimation Policy
            </p>
            <p className="text-[11px] leading-relaxed">
              All prices, calculations, and discounts displayed on Airbnb are transparently estimated using stored property base rates, standard hospitality taxes (12%), platform service fees (5%), and length-of-stay discounts for demonstration and comparison. Final booking totals may reflect applicable seasonal rates, local city surcharges, and host availability confirmed upon checkout.
            </p>
          </div>
        </div>
      </Container>
    </div>
  );
}
