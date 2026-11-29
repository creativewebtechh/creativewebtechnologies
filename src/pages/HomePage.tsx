import { Hero } from '../components/sections/Hero';
import { AboutSection } from '../components/sections/AboutSection';
import { WhatWeDo } from '../components/sections/WhatWeDo';
import { ServiceShowcase } from '../components/sections/ServiceShowcase';
import { CTASection } from '../components/sections/CTASection';
import { TrainingSection } from '../components/sections/TrainingSection';
import { FounderProfile } from '../components/sections/FounderProfile';

export function HomePage() {
  return (
    <>
      <Hero />
      <AboutSection />
      <WhatWeDo />
      <ServiceShowcase />
      <CTASection />
      <TrainingSection />
      <FounderProfile />
    </>
  );
}
