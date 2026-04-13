import { VerifiedIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface ReplyProps {
  authorName: string;
  authorHandle: string;
  authorImage: string;
  content: string;
  isVerified?: boolean;
  timestamp: string;
}

interface XCardProps {
  link?: string;
  authorName?: string;
  authorHandle?: string;
  authorImage?: string;
  content?: string[];
  isVerified?: boolean;
  timestamp?: string;
  reply?: ReplyProps;
}

function XCard({
  link = "https://x.com/dorian_baffier/status/1880291036410572934",
  authorName = "Dorian",
  authorHandle = "dorian_baffier",
  authorImage = "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&q=80",
  content = [
    "All components from KokonutUI can now be open in v0.",
    "1. Click on Open in V0",
    "2. Customize with prompts",
    "3. Deploy to your app",
  ],
  isVerified = true,
  timestamp = "Jan 18, 2025",
  reply = {
    authorName: "shadcn",
    authorHandle: "shadcn",
    authorImage: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300&q=80",
    content: "Awesome.",
    isVerified: true,
    timestamp: "Jan 18",
  },
}: XCardProps) {
  return (
    <Link href={link} target="_blank">
      <div
        className={cn(
          "relative isolate w-full min-w-[320px] max-w-xl overflow-hidden rounded-2xl border p-1.5",
          "border-black/10 bg-gradient-to-br from-black/[0.05] to-black/[0.02] shadow-[0_8px_16px_rgb(0_0_0_/_0.15)]",
          "dark:border-white/10 dark:from-white/[0.05] dark:to-white/[0.02] dark:shadow-[0_8px_16px_rgb(0_0_0_/_0.25)]"
        )}
      >
        <div
          className={cn(
            "relative w-full rounded-xl border p-5",
            "border-black/[0.05] bg-gradient-to-br from-black/[0.05] to-transparent text-black/90",
            "dark:border-white/[0.08] dark:from-white/[0.08] dark:text-white"
          )}
        >
          <div className="flex gap-3">
            <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-full">
              <img src={authorImage} alt={authorName} className="h-full w-full object-cover" />
            </div>

            <div className="flex-1">
              <div className="flex items-start justify-between">
                <div className="flex flex-col">
                  <div className="flex items-center gap-1">
                    <span className="cursor-pointer font-semibold hover:underline">{authorName}</span>
                    {isVerified && <VerifiedIcon className="h-4 w-4 text-blue-400" />}
                  </div>
                  <span className="text-sm text-black/60 dark:text-white/60">@{authorHandle}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-2">
            {content.map((item, index) => (
              <p key={`${item}-${index}`} className="text-base text-black dark:text-white/90">
                {item}
              </p>
            ))}
            <span className="mt-2 block text-sm text-black/50 dark:text-white/50">{timestamp}</span>
          </div>

          {reply && (
            <div className="mt-4 border-t border-black/[0.08] pt-4 dark:border-white/[0.08]">
              <div className="flex gap-3">
                <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-full">
                  <img src={reply.authorImage} alt={reply.authorName} className="h-full w-full object-cover" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-1">
                    <span className="cursor-pointer font-semibold hover:underline">{reply.authorName}</span>
                    {reply.isVerified && <VerifiedIcon className="h-4 w-4 text-blue-400" />}
                    <span className="text-sm text-black/60 dark:text-white/60">@{reply.authorHandle}</span>
                    <span className="text-sm text-black/60 dark:text-white/60">·</span>
                    <span className="text-sm text-black/60 dark:text-white/60">{reply.timestamp}</span>
                  </div>
                  <p className="mt-1 text-sm text-black dark:text-white/80">{reply.content}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

export { XCard };
