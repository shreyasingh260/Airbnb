"use client";

import { useRouter } from "next/navigation";
import React from "react";
import { MdCompareArrows } from "react-icons/md";
import { TbBuildingCastle } from "react-icons/tb";

type Props = {};

function Logo({}: Props) {
  const router = useRouter();

  return (
    <div
      onClick={() => router.push("/")}
      className="cursor-pointer flex items-center gap-2 select-none group"
    >
      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-600 to-rose-500 text-white flex items-center justify-center shadow-md group-hover:shadow-rose-500/30 group-hover:scale-105 transition duration-200">
        <TbBuildingCastle className="text-2xl" />
      </div>
      <div className="flex flex-col">
        <div className="flex items-center gap-1">
          <span className="text-xl font-black tracking-tight text-rose-500">
            Air<span className="text-neutral-900">bnb</span>
          </span>
          <span className="hidden lg:inline-block bg-rose-100 text-rose-700 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded tracking-wider">
            Plus
          </span>
        </div>
        <span className="hidden sm:block text-[10px] text-neutral-400 font-semibold tracking-wide -mt-1">
          Bookings & Price Comparison
        </span>
      </div>
    </div>
  );
}

export default Logo;
