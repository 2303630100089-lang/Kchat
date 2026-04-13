import { ArticleCard } from "@/components/ui/blog-post-card";

export default function BlogPostCardDemo() {
  return (
    <div className="flex w-full justify-center bg-background p-6">
      <ArticleCard
        headline="Shaping Tomorrow: AI & The Web"
        excerpt="From automated coding assistants to intelligent design workflows, AI is redefining how developers build and ship modern applications."
        cover="https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&q=80"
        tag="Innovation"
        readingTime={420}
        writer="John Doe"
        publishedAt={new Date("2025-09-01")}
      />
    </div>
  );
}
