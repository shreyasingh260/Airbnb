"use client";

import Link from "next/link";
import { SafeUser } from "@/types";
import Container from "../Container";
import Logo from "./Logo";
import Search from "./Search";
import UserMenu from "./UserMenu";
import Categories from "./Categories";
import { MdCompareArrows } from "react-icons/md";

type Props = {
  currentUser?: SafeUser | null;
};

function Navbar({ currentUser }: Props) {
  return (
    <div className="fixed w-full bg-white z-10 shadow-sm">
      <div className="py-3 md:py-4 border-b-[1px]">
        <Container>
          <div className="flex flex-row items-center justify-between gap-2 md:gap-4">
            <Logo />
            <Search />
            <div className="flex items-center gap-3">
              <Link
                href="/compare"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-rose-50 via-rose-100/50 to-pink-50 border border-rose-200 hover:border-rose-400 text-rose-600 hover:text-rose-700 text-xs md:text-sm font-bold shadow-sm hover:shadow transition whitespace-nowrap"
              >
                <MdCompareArrows className="text-base text-rose-500" />
                <span>Compare Hotels</span>
              </Link>
              <UserMenu currentUser={currentUser} />
            </div>
          </div>
        </Container>
      </div>
      <Categories />
    </div>
  );
}

export default Navbar;
