// Landing page — assembles all landing sections
import Navbar from "../features/landing/Navbar";
import Hero from "../features/landing/Hero";
import Features from "../features/landing/Features";
import HowItWorks from "../features/landing/HowItWorks";
import AISpotlight from "../features/landing/AISpotlight";
import FinalCTA from "../features/landing/FinalCTA";
import Footer from "../features/landing/Footer";

const Landing = () => (
  <div className="min-h-screen overflow-x-clip bg-white">
    <Navbar />
    <Hero />
    <Features />
    <HowItWorks />
    <AISpotlight />
    <FinalCTA />
    <Footer />
  </div>
);

export default Landing;
