"use client";

import {
  FaRegPaperPlane,
  FaRegHeart,
  FaHeart,
  FaRegBookmark,
  FaBookmark,
} from "react-icons/fa";
import Image from "next/image";
import { useState } from "react";

export interface PostCardProps {
  authorName?: string;
  authorHandle?: string;
  authorAvatar?: string;
  timestamp?: string;
  text?: string;
  imageUrl?: string;
  likedInitial?: boolean;
  bookmarkedInitial?: boolean;
  likesLabel?: string;
  onLike?: () => void;
  onBookmark?: () => void;
  onShare?: () => void;
}

export const PostCard: React.FC<PostCardProps> = ({
  authorName = "HextaStudio",
  authorHandle = "@HextaStudio",
  authorAvatar = "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80",
  timestamp = "7h",
  text = "HextaUI - Gorgeous web components without any effort.\n\nBuild social-ready interfaces in minutes.",
  imageUrl = "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1400&q=80",
  likedInitial = false,
  bookmarkedInitial = false,
  likesLabel,
  onLike,
  onBookmark,
  onShare,
}) => {
  const [liked, setLiked] = useState(likedInitial);
  const [bookmarked, setBookmarked] = useState(bookmarkedInitial);

  const handleLike = () => {
    setLiked((prev) => !prev);
    onLike?.();
  };

  const handleBookmark = () => {
    setBookmarked((prev) => !prev);
    onBookmark?.();
  };

  return (
    <div className="m-4 w-full max-w-[30rem] rounded-3xl border border-primary/10 bg-background p-4 shadow-2xl/10">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={authorAvatar}
            alt={authorName}
            width={35}
            height={35}
            className="rounded-full"
          />
          <div>
            <h3 className="flex flex-col text-sm font-semibold">
              {authorName}
              <span className="flex items-center gap-2 text-sm opacity-70">
                <small>{authorHandle}</small>
                <span>·</span>
                <small>{timestamp}</small>
              </span>
            </h3>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-6">
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{text}</p>
        <Image
          src={imageUrl}
          alt={authorName}
          width={1920}
          height={1080}
          className="max-w-full rounded-lg object-cover"
        />
      </div>

      <div className="mt-4 flex justify-evenly gap-2">
        <button
          onClick={handleLike}
          className="flex grow items-center justify-center gap-3 rounded-xl px-4 py-2 transition hover:bg-secondary"
        >
          {liked ? <FaHeart color="red" /> : <FaRegHeart />}
          <span className="inline max-sm:hidden text-[14px] font-medium opacity-90 transition hover:opacity-100">
            {likesLabel || (liked ? "Liked" : "Like")}
          </span>
        </button>

        <button
          onClick={handleBookmark}
          className="flex grow items-center justify-center gap-3 rounded-xl px-4 py-2 transition hover:bg-secondary"
        >
          {bookmarked ? <FaBookmark color="#00bfff" /> : <FaRegBookmark />}
          <span className="inline max-sm:hidden text-[14px] font-medium opacity-90 transition hover:opacity-100">
            {bookmarked ? "Saved" : "Save"}
          </span>
        </button>

        <button
          onClick={onShare}
          className="flex grow items-center justify-center gap-3 rounded-xl px-4 py-2 transition hover:bg-white/5"
        >
          <FaRegPaperPlane />
          <span className="inline max-sm:hidden text-[14px] font-medium opacity-90 transition hover:opacity-100">
            Share
          </span>
        </button>
      </div>
    </div>
  );
};
