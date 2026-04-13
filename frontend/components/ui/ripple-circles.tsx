"use client";

import * as React from "react";

export const RippleCircles: React.FC = () => {
  return (
    <div className="relative aspect-square h-[250px]">
      <span className="absolute inset-[40%] z-[98] rounded-full border border-gray-500/80 bg-gradient-to-tr from-gray-500/10 to-gray-400/10 backdrop-blur-sm animate-[ripple_2s_infinite_ease-in-out] dark:border-gray-300/80" />
      <span className="absolute inset-[30%] z-[97] rounded-full border border-gray-500/60 bg-gradient-to-tr from-gray-500/10 to-gray-400/10 backdrop-blur-sm animate-[ripple_2s_infinite_ease-in-out_0.2s] dark:border-gray-300/60" />
      <span className="absolute inset-[20%] z-[96] rounded-full border border-gray-500/40 bg-gradient-to-tr from-gray-500/10 to-gray-400/10 backdrop-blur-sm animate-[ripple_2s_infinite_ease-in-out_0.4s] dark:border-gray-300/40" />
      <span className="absolute inset-[10%] z-[95] rounded-full border border-gray-500/30 bg-gradient-to-tr from-gray-500/10 to-gray-400/10 backdrop-blur-sm animate-[ripple_2s_infinite_ease-in-out_0.6s] dark:border-gray-300/30" />
      <span className="absolute inset-0 z-[94] rounded-full border border-gray-500/20 bg-gradient-to-tr from-gray-500/10 to-gray-400/10 backdrop-blur-sm animate-[ripple_2s_infinite_ease-in-out_0.8s] dark:border-gray-300/20" />
    </div>
  );
};
