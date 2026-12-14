import getCurrentUser from "@/app/actions/getCurrentUser";
import ClientOnly from "@/components/ClientOnly";
import { getAllHotels } from "@/lib/hotelService";
import CompareClient from "./CompareClient";

export const metadata = {
  title: "Compare Hotels & Stays | Airbnb Smart Cost Calculator",
  description:
    "Compare hotel prices, calculate total stay costs including taxes and fees, and find the cheapest and best value hotels in your destination.",
};

interface ComparePageProps {
  searchParams: {
    destination?: string;
    checkIn?: string;
    checkOut?: string;
    guests?: string;
    rooms?: string;
    sortBy?: string;
  };
}

export default async function ComparePage({ searchParams }: ComparePageProps) {
  const currentUser = await getCurrentUser();
  const initialHotels = await getAllHotels();

  return (
    <ClientOnly>
      <CompareClient
        currentUser={currentUser}
        initialHotels={initialHotels}
        initialSearchParams={{
          destination: searchParams.destination || "",
          checkIn: searchParams.checkIn,
          checkOut: searchParams.checkOut,
          guests: searchParams.guests ? parseInt(searchParams.guests, 10) : 2,
          rooms: searchParams.rooms ? parseInt(searchParams.rooms, 10) : 1,
          sortBy: (searchParams.sortBy as any) || "lowest-total",
        }}
      />
    </ClientOnly>
  );
}
