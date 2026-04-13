import * as React from "react";
import PostScheduler from "@/components/ui/post-scheduler";

const PostSchedulerDemo = () => {
  return (
    <div className="flex h-[450px] w-full items-start justify-center bg-background p-10 pt-20">
      <PostScheduler />
    </div>
  );
};

export { PostSchedulerDemo as DemoOne };
