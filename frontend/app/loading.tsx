import { RippleCircles } from "@/components/ui/ripple-circles";
import { ChatPreview } from "@/components/ui/chat-preview";

export default function Loading() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--bg-primary)] px-6 py-12">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-20 left-[-100px] h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="absolute bottom-[-120px] right-[-100px] h-72 w-72 rounded-full bg-fuchsia-500/10 blur-3xl" />
      </div>

      <div className="relative z-10 grid w-full max-w-4xl items-center gap-8 md:grid-cols-2">
        <div className="flex flex-col items-center justify-center text-center">
          <RippleCircles />
          <p className="mt-6 text-sm font-semibold tracking-wide text-[var(--syn-comment)]">Loading Super App experience...</p>
        </div>
        <div className="hidden md:block">
          <ChatPreview variation="compact" gradientBackground={false} removeShadow />
        </div>
      </div>
    </main>
  );
}
