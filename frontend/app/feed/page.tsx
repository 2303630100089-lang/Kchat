'use client'

import React, { useState, useEffect, useRef } from 'react'
import useAuthStore from '@/store/useAuthStore'
import api, { isLocalBackendUnavailable } from '@/services/api'
import { supabase } from '@/lib/supabase'
import {
  Plus,
  Loader2, Sparkles, Edit3, Play, Bookmark, Link as ExternalLinkIcon, MessageCircle, Repeat2, Send, X
} from 'lucide-react'
import clsx from 'clsx'
import Link from 'next/link'
import PostComposerModal from '@/components/PostComposerModal'
import SocialPostCard from '@/components/ui/social-post-card'
import { PostCard } from '@/components/ui/post-card'
import { ArticleCard } from '@/components/ui/blog-post-card'
import { XCard } from '@/components/ui/x-gradient-card'
import { SpotifyCard } from '@/components/ui/spotify-card'

// ─── Types ────────────────────────────────────────────────────────────────────
type PostType = 'text' | 'image' | 'video' | 'poll' | 'notice' | 'reddit_post' | 'event' | 'reminder' | 'alert'
interface MediaItem { url: string; type: 'image' | 'video' }

interface Post {
  _id: string; userId: string; userName?: string; userAvatar?: string;
  type: PostType; content: string; media?: MediaItem[];
  likes: string[]; commentCount: number; shares?: any[];
  hashtags?: string[]; mentions?: string[]; location?: { address: string };
  isReel?: boolean; metadata?: any; createdAt: string;
  reports?: any[]; reportCount?: number; isDeleted?: boolean;
  reposts?: any[]; pollVotes?: any;
}

interface FeedComment {
  _id: string
  userName?: string
  userAvatar?: string
  content: string
  createdAt: string
}

const timeAgo = (date: string) => {
  const diffMs = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'now'
  if (mins < 60) return `${mins}m`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.floor(hours / 24)
  return `${days}d`
}

const normalizeHandle = (value?: string) => (value || 'user').toLowerCase().trim().split(/\s+/).join('_')
const extractSpotifyUrl = (value?: string) => {
  if (!value) return undefined
  const match = /https?:\/\/open\.spotify\.com\/[^\s)]+/i.exec(value)
  return match ? match[0] : undefined
}

const AvatarWithFallback = ({ src, name, className }: { src?: string; name?: string; className?: string }) => {
  const [errored, setErrored] = useState(false)
  const label = (name || 'U').trim().charAt(0).toUpperCase() || 'U'

  if (!src || errored) {
    return (
      <div className={clsx('flex items-center justify-center bg-blue-600 text-white font-black', className)}>
        {label}
      </div>
    )
  }

  return <img src={src} className={className} alt={name || 'avatar'} onError={() => setErrored(true)} />
}

// ─── Story Components ────────────────────────────────────────────────────────
const StoryCircle = ({ user, active, onClick }: { user: any; active?: boolean; onClick: () => void }) => (
  <button onClick={onClick} className="flex flex-col items-center gap-1.5 shrink-0 group">
    <div className={clsx(
      "w-16 h-16 rounded-full p-0.5 transition-all group-active:scale-90",
      active ? "bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600" : "bg-[var(--bg-elevated)]"
    )}>
      <div className="w-full h-full rounded-full border-2 border-[var(--bg-primary)] overflow-hidden">
        <AvatarWithFallback src={user.userAvatar} name={user.userName || user.userId} className="w-full h-full object-cover" />
      </div>
    </div>
    <span className="text-[10px] font-bold text-[var(--syn-comment)] truncate w-16 uppercase tracking-tighter">
      {user.userName || 'User'}
    </span>
  </button>
)

// ─── Story Viewer Modal ──────────────────────────────────────────────────────
const StoryViewerModal = ({ story, onClose }: { story: any; onClose: () => void }) => {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm" onClick={onClose}>
      <div className="relative max-w-sm w-full mx-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 mb-3 px-1">
          <AvatarWithFallback src={story.userAvatar} name={story.userName || story.userId} className="w-10 h-10 rounded-full object-cover" />
          <span className="font-bold text-white text-sm">{story.userName || story.userId || 'User'}</span>
          <span className="text-xs text-gray-400 ml-auto">{story.createdAt ? new Date(story.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
        </div>
        {story.mediaType === 'video' ? (
          <video
            src={story.mediaUrl}
            className="w-full rounded-2xl max-h-[70vh] object-cover"
            autoPlay
            controls
            playsInline
          />
        ) : (
          <img
            src={story.mediaUrl}
            alt="Story"
            className="w-full rounded-2xl max-h-[70vh] object-cover"
          />
        )}
        {story.caption && (
          <p className="mt-2 text-white text-sm text-center px-2">{story.caption}</p>
        )}
        <button
          onClick={onClose}
          className="absolute -top-10 right-0 text-white/70 hover:text-white text-2xl font-bold"
          aria-label="Close story"
        >✕</button>
      </div>
    </div>
  )
}

// ─── Main Page ──────────────────────────────────────────────────────────────
export default function FeedPage() {
  const { user } = useAuthStore()
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [posting, setPosting] = useState(false)
  const [stories, setStories] = useState<any[]>([])
  const [showComposer, setShowComposer] = useState(false)
  const [storyUploading, setStoryUploading] = useState(false)
  const [viewingStory, setViewingStory] = useState<any | null>(null)
  const [activeCommentPost, setActiveCommentPost] = useState<Post | null>(null)
  const [comments, setComments] = useState<FeedComment[]>([])
  const [commentInput, setCommentInput] = useState('')
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [resharePost, setResharePost] = useState<Post | null>(null)
  const [reshareNote, setReshareNote] = useState('')
  const [reshareSubmitting, setReshareSubmitting] = useState(false)
  const storyInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchFeed()
    fetchStories()
  }, [])

  const fetchFeed = async () => {
    try {
      setLoading(true)
      const res = await api.post('/social/feed', { followingIds: [], limit: 50 })
      if (res.data.status === 'success') setPosts(res.data.data)
    } catch (e) {
      if (isLocalBackendUnavailable(e)) {
        setPosts([])
        return
      }
      console.error(e)
    } finally { setLoading(false) }
  }

  const fetchStories = async () => {
    try {
      const followingIds = user?.id ? [user.id] : []
      const res = await api.post('/social/stories/feed', { followingIds, userId: user?.id })
      const payload = Array.isArray(res.data) ? res.data : (res.data?.data || [])
      setStories(payload)
    } catch (e) {
      if (isLocalBackendUnavailable(e)) {
        setStories([])
        return
      }
      console.error(e)
    }
  }

  const handleCreateStory = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user?.id) return

    setStoryUploading(true)
    try {
      const safeName = file.name.replace(/\s+/g, '_')
      const path = `stories/${user.id}/${Date.now()}_${safeName}`
      const { error } = await supabase.storage.from('media').upload(path, file, { upsert: true })
      if (error) throw error

      const { data } = supabase.storage.from('media').getPublicUrl(path)
      const mediaUrl = data?.publicUrl
      if (!mediaUrl) throw new Error('No media URL generated')

      await api.post('/social/stories', {
        userId: user.id,
        userName: user.name || 'User',
        userAvatar: user.avatar || '',
        mediaUrl,
        mediaType: file.type.startsWith('video/') ? 'video' : 'image',
        caption: ''
      })

      await fetchStories()
    } catch (err) {
      console.error('Failed to create story:', err)
      alert('Unable to upload story right now. Please try again.')
    } finally {
      setStoryUploading(false)
      e.target.value = ''
    }
  }

  const handleCreatePost = async (postData: any) => {
    setPosting(true)
    try {
      const payload = {
        userId: user?.id,
        userName: user?.name,
        userAvatar: user?.avatar,
        ...postData
      }
      const res = await api.post('/social/posts', payload)
      if (res.data.status === 'success') {
        setPosts([res.data.data, ...posts])
      }
    } catch (e) { console.error(e) } finally { setPosting(false) }
  }

  const handleLike = async (postId: string) => {
    try {
      await api.post('/social/posts/like', { postId, userId: user?.id })
      setPosts(prev => prev.map(p => {
        if (p._id !== postId) return p
        const likes = p.likes.includes(user?.id || '') 
          ? p.likes.filter(id => id !== user?.id)
          : [...p.likes, user?.id || '']
        return { ...p, likes }
      }))
    } catch (e) { console.error(e) }
  }

  const handleBookmark = async (postId: string) => {
    try {
      await api.post('/social/posts/bookmark', { postId, userId: user?.id })
      setPosts(prev => prev.map(p => {
        if (p._id !== postId) return p
        const savedBy = (p as any).savedBy || []
        const isBookmarked = savedBy.includes(user?.id || '')
        return { ...p, savedBy: isBookmarked ? savedBy.filter((id: string) => id !== user?.id) : [...savedBy, user?.id || ''] }
      }))
    } catch (e) { console.error(e) }
  }

  const handleRepost = async (postId: string) => {
    try {
      const res = await api.post('/social/posts/repost', { postId, userId: user?.id })
      if (res.data.status === 'success') {
        alert('Post reposted!')
        fetchFeed()
      }
    } catch (e) { console.error(e) }
  }

  const handleShare = async (postId: string, targetUserIds: string[]) => {
    try {
      if (!targetUserIds.length) {
        const shareUrl = typeof globalThis !== 'undefined' && 'location' in globalThis
          ? `${globalThis.location.origin}/feed?post=${postId}`
          : `/feed?post=${postId}`
        if (typeof navigator !== 'undefined' && navigator.share) {
          await navigator.share({ title: 'SuperApp Post', url: shareUrl })
        } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
          await navigator.clipboard.writeText(shareUrl)
          alert('Post link copied!')
        }
        return
      }
      await api.post('/social/posts/share', { postId, userId: user?.id, targetUserIds })
      alert('Post shared!')
    } catch (e) { console.error(e) }
  }

  const openComments = async (post: Post) => {
    try {
      setActiveCommentPost(post)
      setCommentsLoading(true)
      const res = await api.get(`/social/posts/${post._id}/comments?sort=top`)
      setComments(res.data?.data || [])
    } catch (e) {
      console.error(e)
      setComments([])
    } finally {
      setCommentsLoading(false)
    }
  }

  const submitComment = async () => {
    if (!activeCommentPost || !commentInput.trim() || !user?.id) return
    try {
      const res = await api.post('/social/posts/comment', {
        postId: activeCommentPost._id,
        parentId: null,
        userId: user?.id, 
        userName: user?.name || 'User',
        userAvatar: user?.avatar || '',
        content: commentInput.trim()
      })
      if (res.data.status === 'success') {
        setComments(prev => [res.data.data, ...prev])
        setCommentInput('')
        setPosts(prev => prev.map(p => p._id === activeCommentPost._id
          ? { ...p, commentCount: (p.commentCount || 0) + 1 }
          : p))
      }
    } catch (e) { console.error(e) }
  }

  const submitReshare = async () => {
    if (!resharePost || !user?.id) return
    try {
      setReshareSubmitting(true)
      await handleRepost(resharePost._id)
      if (reshareNote.trim()) {
        await api.post('/social/posts', {
          userId: user.id,
          userName: user.name || 'User',
          userAvatar: user.avatar || '',
          type: 'text',
          content: reshareNote.trim(),
          metadata: {
            reshare: {
              originalPostId: resharePost._id,
              authorName: resharePost.userName || 'User',
              content: resharePost.content,
            }
          }
        })
      }
      setResharePost(null)
      setReshareNote('')
      await fetchFeed()
    } catch (e) {
      console.error(e)
    } finally {
      setReshareSubmitting(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto pb-24 min-h-screen relative">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 left-[-120px] h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="absolute top-40 right-[-120px] h-72 w-72 rounded-full bg-fuchsia-500/10 blur-3xl" />
      </div>

      {/* Stories Bar */}
      <div className="flex gap-4 overflow-x-auto p-6 no-scrollbar bg-[var(--bg-card)]/85 border-b border-gray-200/20 dark:border-gray-800/40 sticky top-0 z-20 shadow-lg backdrop-blur-xl">
        <input
          ref={storyInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleCreateStory}
          className="hidden"
        />
        <div className="flex flex-col items-center gap-1.5 shrink-0">
          <div
            onClick={() => !storyUploading && storyInputRef.current?.click()}
            className="w-16 h-16 rounded-full border-2 border-dashed border-gray-400/40 dark:border-gray-700/50 flex items-center justify-center p-1 cursor-pointer hover:border-blue-500 transition-all"
          >
            <div className="w-full h-full rounded-full bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--syn-comment)]">
              {storyUploading ? <Loader2 size={22} className="animate-spin" /> : <Plus size={24} />}
            </div>
          </div>
          <span className="text-[10px] font-black text-[var(--syn-comment)] uppercase tracking-tighter">
            {storyUploading ? 'Uploading...' : 'Your Story'}
          </span>
        </div>
        {stories.map((s, i) => <StoryCircle key={i} user={s} active={s.hasUnviewed} onClick={() => setViewingStory(s)} />)}
      </div>

      {/* Post Composer Button + Quick Links */}
      <div className="p-6 bg-[var(--bg-card)]/95 border-b border-gray-200/20 dark:border-gray-800/40 mb-6 shadow-lg">
        <button
          onClick={() => setShowComposer(true)}
          className="w-full flex items-center gap-3 p-3.5 bg-[var(--bg-elevated)]/90 border border-gray-200/20 dark:border-gray-800/40 rounded-2xl hover:border-blue-500/40 hover:bg-[var(--bg-elevated)] transition-all group mb-3"
        >
          <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-gray-200/30 dark:border-gray-700/40">
            <AvatarWithFallback src={user?.avatar} name={user?.name || user?.id} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 text-left">
            <p className="font-semibold text-sm text-[var(--text-primary)]">Share an update with your network</p>
            <p className="text-xs text-[var(--syn-comment)]">Post text, media, poll, event, or reminder</p>
          </div>
          <Edit3 size={18} className="text-[var(--syn-function)] group-hover:scale-105 transition-transform" />
        </button>
        <div className="grid grid-cols-3 gap-2">
          <Link href="/reels"
            className="flex items-center justify-center gap-1.5 py-2.5 bg-[var(--bg-elevated)] border border-gray-200/20 dark:border-gray-800/40 rounded-xl text-xs font-semibold text-[var(--text-primary)] hover:border-pink-500/40 hover:text-pink-500 transition-all">
            <Play size={14} /> Reels
          </Link>
          <Link href="/bookmarks"
            className="flex items-center justify-center gap-1.5 py-2.5 bg-[var(--bg-elevated)] border border-gray-200/20 dark:border-gray-800/40 rounded-xl text-xs font-semibold text-[var(--syn-comment)] hover:text-yellow-500 hover:border-yellow-500/40 transition-all">
            <Bookmark size={14} /> Saved
          </Link>
          <Link href="/explore"
            className="flex items-center justify-center gap-1.5 py-2.5 bg-[var(--bg-elevated)] border border-gray-200/20 dark:border-gray-800/40 rounded-xl text-xs font-semibold text-[var(--syn-comment)] hover:text-blue-500 hover:border-blue-500/40 transition-all">
            Explore
          </Link>
        </div>
      </div>

      {/* Posts Feed */}
      <div className="px-4">
        {loading ? (
          <div className="space-y-6">
            {[1,2,3].map(i => (
              <div key={i} className="bg-[var(--bg-card)] p-6 rounded-[2rem] border border-gray-200/20 dark:border-gray-800/40 animate-pulse">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-2xl bg-[var(--bg-elevated)]" />
                  <div className="space-y-2">
                    <div className="w-24 h-3 bg-[var(--bg-elevated)] rounded" />
                    <div className="w-16 h-2 bg-[var(--bg-elevated)] rounded" />
                  </div>
                </div>
                <div className="w-full h-4 bg-[var(--bg-elevated)] rounded mb-2" />
                <div className="w-3/4 h-4 bg-[var(--bg-elevated)] rounded mb-4" />
                <div className="w-full h-48 bg-[var(--bg-elevated)] rounded-[1.5rem]" />
              </div>
            ))}
          </div>
        ) : posts.length > 0 ? (
          posts.map(p => {
            const linkMatch = /https?:\/\/\S+/.exec(p.content || '')
            const linkUrl = p.metadata?.link?.url || linkMatch?.[0]
            const spotifyUrl = p.metadata?.spotify?.url || extractSpotifyUrl(p.content)
            const spotifyMeta = p.metadata?.spotify || {}
            const hasMedia = !!(p.media && p.media.length > 0)
            const isReshare = (p.reposts?.length || 0) > 0 || !!p.metadata?.reshare
            const isSpotifyPost = !!spotifyUrl || !!p.metadata?.spotify
            const isArticleLike = !isSpotifyPost && (p.type === 'reddit_post' || !!p.metadata?.article || !!p.metadata?.link)

            if (isReshare) {
              return (
                <div key={p._id} className="mb-6">
                  <XCard
                    authorName={p.userName || 'User'}
                    authorHandle={normalizeHandle(p.userName || p.userId || 'user')}
                    authorImage={p.userAvatar || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&q=80'}
                    content={[p.content || 'Reshared post']}
                    timestamp={new Date(p.createdAt).toLocaleDateString()}
                    reply={p.metadata?.reshare ? {
                      authorName: p.metadata.reshare.authorName || 'Original Author',
                      authorHandle: p.metadata.reshare.authorHandle || 'original_author',
                      authorImage: p.metadata.reshare.authorImage || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&q=80',
                      content: p.metadata.reshare.content || 'Original post',
                      isVerified: !!p.metadata.reshare.isVerified,
                      timestamp: p.metadata.reshare.timestamp || 'recently',
                    } : undefined}
                  />
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <button onClick={() => openComments(p)} className="flex items-center justify-center gap-1 rounded-xl border border-gray-200/30 px-3 py-2 text-xs font-semibold text-[var(--syn-comment)] hover:bg-[var(--bg-elevated)]">
                      <MessageCircle size={14} /> {p.commentCount || 0}
                    </button>
                    <button onClick={() => setResharePost(p)} className="flex items-center justify-center gap-1 rounded-xl border border-gray-200/30 px-3 py-2 text-xs font-semibold text-[var(--syn-comment)] hover:bg-[var(--bg-elevated)] hover:text-green-500">
                      <Repeat2 size={14} /> Reshare
                    </button>
                    <button onClick={() => handleShare(p._id, [])} className="flex items-center justify-center gap-1 rounded-xl border border-gray-200/30 px-3 py-2 text-xs font-semibold text-[var(--syn-comment)] hover:bg-[var(--bg-elevated)] hover:text-blue-500">
                      <Send size={14} /> Share
                    </button>
                  </div>
                </div>
              )
            }

            if (hasMedia && (p.type === 'image' || p.type === 'video' || p.type === 'text')) {
              return (
                <div key={p._id} className="mb-6 flex justify-center">
                  <PostCard
                    authorName={p.userName || 'User'}
                    authorHandle={`@${normalizeHandle(p.userName || p.userId || 'user')}`}
                    authorAvatar={p.userAvatar || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80'}
                    timestamp={timeAgo(p.createdAt)}
                    text={p.content}
                    imageUrl={p.media?.[0]?.url || 'https://images.unsplash.com/photo-1517142089942-ba376ce32a2e?w=1400&q=80'}
                    likesLabel={`${p.likes?.length || 0} Likes`}
                    likedInitial={!!p.likes?.includes(user?.id || '')}
                    bookmarkedInitial={!!p.metadata?.isBookmarked}
                    onLike={() => handleLike(p._id)}
                    onBookmark={() => handleBookmark(p._id)}
                    onShare={() => setResharePost(p)}
                  />
                </div>
              )
            }

            if (isArticleLike) {
              return (
                <div key={p._id} className="mb-6 flex justify-center">
                  <div>
                    <ArticleCard
                      headline={p.metadata?.article?.title || p.content?.slice(0, 70) || 'Post'}
                      excerpt={p.metadata?.article?.excerpt || p.content || 'Read this update from your feed.'}
                      cover={p.metadata?.article?.cover || 'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?w=1400&q=80'}
                      tag={p.metadata?.article?.tag || 'Feed'}
                      readingTime={p.metadata?.article?.readingTime || 240}
                      writer={p.userName || 'User'}
                      publishedAt={new Date(p.createdAt)}
                      clampLines={3}
                    />
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      <button onClick={() => openComments(p)} className="flex items-center justify-center gap-1 rounded-xl border border-gray-200/30 px-3 py-2 text-xs font-semibold text-[var(--syn-comment)] hover:bg-[var(--bg-elevated)]">
                        <MessageCircle size={14} /> {p.commentCount || 0}
                      </button>
                      <button onClick={() => setResharePost(p)} className="flex items-center justify-center gap-1 rounded-xl border border-gray-200/30 px-3 py-2 text-xs font-semibold text-[var(--syn-comment)] hover:bg-[var(--bg-elevated)] hover:text-green-500">
                        <Repeat2 size={14} /> Reshare
                      </button>
                      <button onClick={() => handleShare(p._id, [])} className="flex items-center justify-center gap-1 rounded-xl border border-gray-200/30 px-3 py-2 text-xs font-semibold text-[var(--syn-comment)] hover:bg-[var(--bg-elevated)] hover:text-blue-500">
                        <Send size={14} /> Share
                      </button>
                    </div>
                  </div>
                </div>
              )
            }

            if (isSpotifyPost) {
              return (
                <div key={p._id} className="mb-6 flex justify-center">
                  <div>
                    <SpotifyCard
                      title={spotifyMeta.title || spotifyMeta.track || p.metadata?.music?.title || 'Spotify Track'}
                      artist={spotifyMeta.artist || p.metadata?.music?.artist || p.userName || 'Unknown Artist'}
                      album={spotifyMeta.album || p.metadata?.music?.album}
                      artwork={spotifyMeta.artwork || spotifyMeta.image || p.media?.[0]?.url}
                      duration={spotifyMeta.duration || p.metadata?.music?.duration}
                      spotifyUrl={spotifyUrl || 'https://open.spotify.com/'}
                      caption={p.content}
                    />
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      <button onClick={() => openComments(p)} className="flex items-center justify-center gap-1 rounded-xl border border-gray-200/30 px-3 py-2 text-xs font-semibold text-[var(--syn-comment)] hover:bg-[var(--bg-elevated)]">
                        <MessageCircle size={14} /> {p.commentCount || 0}
                      </button>
                      <button onClick={() => setResharePost(p)} className="flex items-center justify-center gap-1 rounded-xl border border-gray-200/30 px-3 py-2 text-xs font-semibold text-[var(--syn-comment)] hover:bg-[var(--bg-elevated)] hover:text-green-500">
                        <Repeat2 size={14} /> Reshare
                      </button>
                      <button onClick={() => handleShare(p._id, [])} className="flex items-center justify-center gap-1 rounded-xl border border-gray-200/30 px-3 py-2 text-xs font-semibold text-[var(--syn-comment)] hover:bg-[var(--bg-elevated)] hover:text-blue-500">
                        <Send size={14} /> Share
                      </button>
                    </div>
                  </div>
                </div>
              )
            }

            return (
              <div key={p._id} className="mb-6">
                <SocialPostCard
                  author={{
                    name: p.userName || 'User',
                    username: normalizeHandle(p.userName || p.userId || 'user'),
                    avatar: p.userAvatar || 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&q=80',
                    timeAgo: timeAgo(p.createdAt),
                  }}
                  content={{
                    text: p.content,
                    link: linkUrl ? {
                      title: p.metadata?.link?.title || 'Open shared link',
                      description: p.metadata?.link?.description || linkUrl,
                      icon: <ExternalLinkIcon className="w-5 h-5 text-blue-500" />,
                    } : undefined,
                  }}
                  engagement={{
                    likes: p.likes?.length || 0,
                    comments: p.commentCount || 0,
                    shares: p.shares?.length || p.reposts?.length || 0,
                    isLiked: !!p.likes?.includes(user?.id || ''),
                    isBookmarked: !!p.metadata?.isBookmarked,
                  }}
                  onLike={() => handleLike(p._id)}
                  onComment={() => openComments(p)}
                  onShare={() => setResharePost(p)}
                  onBookmark={() => handleBookmark(p._id)}
                />
              </div>
            )
          })
        ) : (
          <div className="text-center py-12">
            <Sparkles size={48} className="mx-auto text-[var(--syn-comment)] mb-3" />
            <p className="text-[var(--text-primary)] font-bold">No posts yet. Be the first to post! 🚀</p>
          </div>
        )}
      </div>

      {/* Post Composer Modal */}
      <PostComposerModal
        isOpen={showComposer}
        onClose={() => setShowComposer(false)}
        onSubmit={handleCreatePost}
        isLoading={posting}
      />

      {/* Story Viewer Modal */}
      {viewingStory && (
        <StoryViewerModal
          story={viewingStory}
          onClose={() => setViewingStory(null)}
        />
      )}

      {/* Comments Modal */}
      {activeCommentPost && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-3xl border border-gray-200/20 dark:border-gray-800/40 bg-[var(--bg-card)] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-black text-[var(--text-primary)]">Comments</h3>
              <button onClick={() => setActiveCommentPost(null)} className="rounded-lg p-1 hover:bg-[var(--bg-elevated)]">
                <X size={18} />
              </button>
            </div>
            <p className="mb-3 text-sm text-[var(--syn-comment)] line-clamp-2">{activeCommentPost.content}</p>

            <div className="max-h-72 space-y-2 overflow-y-auto rounded-2xl border border-gray-200/20 p-3">
              {commentsLoading ? (
                <p className="text-xs text-[var(--syn-comment)]">Loading comments...</p>
              ) : comments.length ? (
                comments.map(c => (
                  <div key={c._id} className="rounded-xl bg-[var(--bg-elevated)] p-2.5">
                    <p className="text-[11px] font-bold text-blue-500">{c.userName || 'User'} · {timeAgo(c.createdAt)}</p>
                    <p className="text-sm text-[var(--text-primary)]">{c.content}</p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-[var(--syn-comment)]">No comments yet.</p>
              )}
            </div>

            <div className="mt-3 flex gap-2">
              <input
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 rounded-xl border border-gray-200/20 bg-[var(--bg-elevated)] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500/30"
              />
              <button onClick={submitComment} className="rounded-xl bg-blue-500 px-4 py-2 text-sm font-bold text-white hover:brightness-110">
                Send
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reshare Modal */}
      {resharePost && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-gray-200/20 dark:border-gray-800/40 bg-[var(--bg-card)] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-black text-[var(--text-primary)]">Reshare Post</h3>
              <button onClick={() => setResharePost(null)} className="rounded-lg p-1 hover:bg-[var(--bg-elevated)]">
                <X size={18} />
              </button>
            </div>
            <p className="mb-3 text-sm text-[var(--syn-comment)] line-clamp-3">{resharePost.content}</p>
            <textarea
              value={reshareNote}
              onChange={(e) => setReshareNote(e.target.value)}
              rows={3}
              placeholder="Add your note (optional)"
              className="w-full rounded-xl border border-gray-200/20 bg-[var(--bg-elevated)] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <div className="mt-3 flex gap-2">
              <button onClick={() => handleShare(resharePost._id, [])} className="flex-1 rounded-xl border border-gray-200/20 px-3 py-2 text-sm font-semibold hover:bg-[var(--bg-elevated)]">
                Copy Link
              </button>
              <button
                onClick={submitReshare}
                disabled={reshareSubmitting}
                className="flex-1 rounded-xl bg-zinc-900 px-3 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60"
              >
                {reshareSubmitting ? 'Posting...' : 'Reshare'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
