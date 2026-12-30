import { Curtain } from "@/components/Curtain";
import { Hero } from "@/components/Hero";
import { Jump } from "@/components/Jump";
import { PileProvider } from "@/components/Pile";
import { Plan } from "@/components/Plan";
import { Price } from "@/components/Price";
import { Problems } from "@/components/Problems";
import { Sign } from "@/components/Sign";
import { Wall } from "@/components/Wall";

export default function Page() {
  return (
    <PileProvider>
      <Jump />
      <main>
        <Hero />
        <Plan />
        <Problems />
        <Curtain />
        <Wall />
        <Price />
        <Sign />
      </main>
    </PileProvider>
  );
}
