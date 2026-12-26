import { Curtain } from "@/components/Curtain";
import { Folded } from "@/components/Folded";
import { Jump } from "@/components/Jump";
import { Line } from "@/components/Line";
import { PileProvider } from "@/components/Pile";
import { Price } from "@/components/Price";
import { Shirt } from "@/components/Shirt";
import { Shredder } from "@/components/Shredder";
import { Sign } from "@/components/Sign";
import { Wall } from "@/components/Wall";
import { Washer } from "@/components/Washer";

export default function Page() {
  return (
    <PileProvider>
      <Jump />
      <main>
        <Shirt />
        <Line />
        <Curtain />
        <Shredder />
        <Wall />
        <Folded />
        <Washer />
        <Price />
        <Sign />
      </main>
    </PileProvider>
  );
}
