import { Answer } from "@/components/Answer";
import { Doors } from "@/components/Doors";
import { Jump } from "@/components/Jump";
import { Heap } from "@/components/Heap";
import { Mixer } from "@/components/Mixer";
import { Opening } from "@/components/Opening";
import { PileProvider } from "@/components/Pile";
import { Price } from "@/components/Price";
import { Stops } from "@/components/Stops";
import { WallBuilder } from "@/components/WallBuilder";
import { Weeks } from "@/components/Weeks";

export default function Page() {
  return (
    <PileProvider>
      <Jump />
      <main>
        <Opening />
        <Heap />
        <Doors />
        <WallBuilder />
        <Mixer />
        <Stops />
        <Weeks />
        <Price />
        <Answer />
      </main>
    </PileProvider>
  );
}
