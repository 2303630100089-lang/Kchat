import { XCard } from "@/components/ui/x-gradient-card";

const XCardDummyData = {
  authorName: "Dorian",
  authorHandle: "dorian_baffier",
  authorImage: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&q=80",
  content: [
    "All components from KokonutUI can now be open in v0.",
    "1. Click on Open in V0",
    "2. Customize with prompts",
    "3. Deploy to your app",
  ],
  isVerified: true,
  timestamp: "Jan 18, 2025",
  reply: {
    authorName: "shadcn",
    authorHandle: "shadcn",
    authorImage: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300&q=80",
    content: "Awesome.",
    isVerified: true,
    timestamp: "Jan 18",
  },
};

function XCardDemoDefault() {
  return <XCard {...XCardDummyData} />;
}

export { XCardDemoDefault };
