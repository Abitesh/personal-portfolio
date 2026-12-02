import { OpeningExperience } from '@/experience/opening-experience';
import { WorldIndex } from '@/components/world-index';
import { PortfolioJourney } from '@/components/day5/shared-portfolio';

export default function Home() {
  return (
    <>
      <OpeningExperience />
      <WorldIndex />
      <PortfolioJourney />
    </>
  );
}
