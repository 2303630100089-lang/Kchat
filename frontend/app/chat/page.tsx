'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import useAuthStore from '@/store/useAuthStore'
import api, { isLocalBackendUnavailable } from '@/services/api'
import Link from 'next/link'
import {
  Search, Plus, MessageCircle, X, Users, Hash, ChevronRight,
  Loader2, Phone, Video, MoreVertical, Pin, Volume2, VolumeX,
  UserPlus, Send, Smile, Paperclip, Image as ImageIcon, Mic, Radio, Settings, Bell
} from 'lucide-react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'

// ── shadcn/ui components ──
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

// ─── Types ────────────────────────────────────────────────────────────────────
type ModalType = 'chat' | 'group' | 'channel' | null

interface Conversation {
  _id: string
  id: string
  type: 'chat' | 'group' | 'channel'
  chatName?: string
  name?: string
  groupId?: string
  chatId?: string
  users?: any[]
  latestMessage?: { content: string }
  updatedAt?: string
  createdAt?: string
  members?: number
  isOnline?: boolean
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const getChannelIcon = (type: string) => {
  switch (type) {
    case 'group': return <Users className="w-4 h-4 text-muted-foreground" />
    case 'channel': return <Hash className="w-4 h-4 text-muted-foreground" />
    case 'broadcast': return <Radio className="w-4 h-4 text-muted-foreground" />
    default: return <MessageCircle className="w-4 h-4 text-muted-foreground" />
  }
}

const getChannelEmoji = (type: string) => {
  switch (type) {
    case 'group': return '👥'
    case 'channel': return '📢'
    case 'broadcast': return '📡'
    default: return '💬'
  }
}

export default function ChatListPage() {
  const { user } = useAuthStore()
  const router = useRouter()
  const queryClient = useQueryClient()
  const searchParams = useSearchParams()

  const [searchQuery, setSearchQuery] = useState('')
  const [modal, setModal] = useState<ModalType>(null)
  const [modalName, setModalName] = useState('')
  const [modalDesc, setModalDesc] = useState('')
  const [selectedUsers, setSelectedUsers] = useState<any[]>([])
  const [creating, setCreating] = useState(false)
  const [activeTab, setActiveTab] = useState('all')
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null)
  const [messageInput, setMessageInput] = useState('')
  const [isMuted, setIsMuted] = useState(false)

  useEffect(() => {
    if (searchParams.get('search') === 'true') setSearchQuery(' ')
  }, [searchParams])

  // ── Fetch conversations ──
  const { data: allConversations = [], isLoading: chatsLoading } = useQuery({
    queryKey: ['conversations', user?.id],
    queryFn: async () => {
      const [regularChats, superGroups, superChannels] = await Promise.all([
        api.get(`/chats?userId=${user?.id}`).then(r => r.data).catch(() => []),
        api.get(`/super-comm/group/user/${user?.id}`).then(r => r.data).catch(() => []),
        api.get(`/super-comm/channel/user/${user?.id}`).then(r => r.data).catch(() => [])
      ])

      const merged = [
        ...regularChats.map((c: any) => ({
          ...c, type: 'chat' as const,
          id: `chat-${c._id || Math.random()}`,
          isOnline: Math.random() > 0.4,
          members: c.users?.length || 2,
        })),
        ...(Array.isArray(superGroups) ? superGroups : []).map((g: any) => ({
          ...g.chat, type: 'group' as const,
          groupId: g.group?._id,
          id: `group-${g.group?._id || Math.random()}`,
          name: g.group?.name || g.chat?.chatName || 'Group',
          isOnline: true,
          members: g.group?.participants?.length || 0,
        })),
        ...(Array.isArray(superChannels) ? superChannels : []).map((c: any) => ({
          ...c, type: 'channel' as const,
          chatId: c._id,
          id: `channel-${c._id || Math.random()}`,
          name: c.name || 'Channel',
          isOnline: true,
          members: c.subscriberCount || 0,
        }))
      ]

      return merged.sort((a, b) =>
        new Date(b.updatedAt || b.createdAt || 0).getTime() -
        new Date(a.updatedAt || a.createdAt || 0).getTime()
      )
    },
    enabled: !!user?.id
  })

  // ── Search users ──
  const { data: searchUsers = [], isFetching: searching } = useQuery({
    queryKey: ['user-search', searchQuery.trim()],
    queryFn: async () => {
      const q = searchQuery.trim()
      const { data } = await api.get('/users/profile/list').catch(() => ({ data: [] }))
      const list: any[] = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : []
      if (!q) return list

      const profileResults: any[] = await api
        .get(`/super-comm/profile/search?q=${encodeURIComponent(q)}`)
        .then((r) => (Array.isArray(r.data) ? r.data : []))
        .catch(() => [])

      const profileMapped = profileResults.map((p: any) => ({
        userId: p.userId, _id: p.userId,
        name: p.username, avatar: p.avatar,
        username: p.username, uniqueId: p.uniqueId,
      }))

      const combined = [...list, ...profileMapped]
      const seen = new Set<string>()
      const deduped = combined.filter((u) => {
        const id = u.userId || u._id
        if (seen.has(id)) return false
        seen.add(id)
        return true
      })

      return deduped.filter((u: any) =>
        u.name?.toLowerCase().includes(q.toLowerCase()) ||
        u.username?.toLowerCase().includes(q.toLowerCase()) ||
        u.uniqueId?.toLowerCase().includes(q.toLowerCase()) ||
        u.userId?.toLowerCase().includes(q.toLowerCase())
      )
    },
    enabled: true
  })

  // ── Modal: toggle user selection ──
  const toggleUser = (u: any) => {
    const id = u.userId || u._id
    setSelectedUsers(prev =>
      prev.find(x => (x.userId || x._id) === id) ? prev.filter(x => (x.userId || x._id) !== id) : [...prev, u]
    )
  }

  // ── Modal: create group/channel/chat ──
  const handleCreate = async () => {
    if (!user?.id) return
    setCreating(true)
    try {
      if (modal === 'channel') {
        const res = await api.post('/super-comm/channel/create', {
          name: modalName, description: modalDesc, ownerId: user.id
        })
        const channelId = res.data?._id || res.data?.id
        if (channelId && selectedUsers.length > 0) {
          await api.post(`/super-comm/channel/${channelId}/members`, {
            userIds: selectedUsers.map(u => u.userId || u._id)
          }).catch(() => {})
        }
      } else if (modal === 'group') {
        await api.post('/super-comm/group/create', {
          name: modalName, description: modalDesc,
          participants: selectedUsers.map(u => u.userId || u._id),
          adminId: user.id
        })
      } else if (modal === 'chat' && selectedUsers.length > 0) {
        const targetId = selectedUsers[0].userId || selectedUsers[0]._id
        await api.post('/chats', { userId: user.id, targetUserId: targetId })
        router.push(`/chat/${targetId}`)
        setModal(null); return
      }
      queryClient.invalidateQueries({ queryKey: ['conversations', user?.id] })
      setModal(null); setModalName(''); setModalDesc(''); setSelectedUsers([])
    } catch (e) {
      if (isLocalBackendUnavailable(e)) {
        setModal(null)
        setModalName('')
        setModalDesc('')
        setSelectedUsers([])
        return
      }
      console.error(e)
    }
    finally { setCreating(false) }
  }

  const handleSendMessage = () => {
    if (messageInput.trim() && selectedConversation) {
      // In a full implementation, this would send via API/socket
      setMessageInput('')
    }
  }

  const isSearching = searchQuery.trim().length > 0

  // Filter conversations by tab
  const filteredConversations = allConversations.filter((c: any) =>
    activeTab === 'all' ||
    (activeTab === 'groups' && c.type === 'group') ||
    (activeTab === 'channels' && c.type === 'channel') ||
    (activeTab === 'direct' && c.type === 'chat')
  )

  const getConversationName = (chat: any) => {
    const otherUser = chat.users?.find((u: any) => u.userId !== user?.id)
    return chat.chatName || chat.name || otherUser?.name || otherUser?.userId || 'Chat'
  }

  const getConversationHref = (chat: any) => {
    if (chat.type === 'group') return `/chat/group/${chat.groupId}`
    if (chat.type === 'channel') return `/channels/${chat.chatId}`
    return `/chat/${chat._id}`
  }

  return (
    <div className="flex h-full bg-background overflow-hidden">
      {/* ── Create Modal ── */}
      {modal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4">
            {/* Modal Header */}
            <div className="p-6 border-b flex justify-between items-center">
              <div>
                <h3 className="font-semibold text-lg text-foreground capitalize">
                  Create {modal}
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {modal === 'channel' ? '📢 Broadcast to subscribers' : modal === 'group' ? '👥 Group conversation' : '💬 Direct message'}
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setModal(null)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              {modal !== 'chat' && (
                <>
                  <Input
                    value={modalName}
                    onChange={e => setModalName(e.target.value)}
                    placeholder={`${modal === 'channel' ? 'Channel' : 'Group'} name`}
                  />
                  <Input
                    value={modalDesc}
                    onChange={e => setModalDesc(e.target.value)}
                    placeholder="Description (optional)"
                  />
                </>
              )}

              <div>
                <p className="text-xs font-medium text-muted-foreground mb-3">
                  {modal === 'chat' ? 'Select person' : 'Add members'}
                </p>

                {selectedUsers.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {selectedUsers.map(u => (
                      <Badge key={u.userId || u._id} variant="secondary" className="gap-1.5">
                        {u.name}
                        <button onClick={() => toggleUser(u)} className="hover:text-destructive">
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}

                <ScrollArea className="h-48">
                  <div className="space-y-1">
                    {searchUsers.map((u: any) => (
                      <label
                        key={u.userId || u._id}
                        className="flex items-center gap-3 p-2.5 hover:bg-accent rounded-lg cursor-pointer transition-colors"
                      >
                        <input
                          type={modal === 'chat' ? 'radio' : 'checkbox'}
                          name="user"
                          checked={!!selectedUsers.find(x => (x.userId || x._id) === (u.userId || u._id))}
                          onChange={() => modal === 'chat' ? setSelectedUsers([u]) : toggleUser(u)}
                          className="accent-primary w-4 h-4"
                        />
                        <Avatar className="w-9 h-9">
                          <AvatarImage src={u.avatar} />
                          <AvatarFallback>{(u.name || 'U')[0].toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{u.name}</p>
                          <p className="text-xs text-muted-foreground truncate">@{u.userId || u._id}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t">
              <Button
                onClick={handleCreate}
                disabled={creating || (modal !== 'chat' && !modalName.trim()) || (modal === 'chat' && selectedUsers.length === 0)}
                className="w-full"
              >
                {creating && <Loader2 className="w-4 h-4 animate-spin" />}
                {modal === 'chat' ? '💬 Open Chat' : `✨ Create ${modal}`}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* ── Sidebar ── */}
      <div className="w-80 border-r flex flex-col bg-card">
        {/* Sidebar Header */}
        <div className="p-4 border-b">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-foreground">Messages</h1>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" onClick={() => setModal('chat')}>
                <Plus className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setModal('group')}>
                <Users className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setModal('channel')}>
                <Hash className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search people, groups..."
              className="pl-9"
            />
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
              <TabsTrigger value="direct" className="text-xs">Direct</TabsTrigger>
              <TabsTrigger value="groups" className="text-xs">Groups</TabsTrigger>
              <TabsTrigger value="channels" className="text-xs">Channels</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Conversations List */}
        <ScrollArea className="flex-1">
          <div className="p-2">
            {isSearching ? (
              /* Search Results */
              <div className="space-y-1">
                <p className="px-3 py-2 text-xs font-medium text-muted-foreground">People</p>
                {searching && (
                  <div className="p-8 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                    <p className="text-sm text-muted-foreground mt-2">Searching...</p>
                  </div>
                )}
                {searchUsers.length > 0 && searchUsers.map((u: any) => (
                  <Link
                    href={`/chat/${u.userId || u._id}`}
                    key={u.userId || u._id}
                    className="flex items-center gap-3 p-3 hover:bg-accent rounded-lg transition-colors group"
                  >
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={u.avatar} />
                      <AvatarFallback>{(u.name || 'U')[0].toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{u.name}</p>
                      <p className="text-xs text-muted-foreground truncate">@{u.userId || u._id}</p>
                    </div>
                    <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <MessageCircle className="w-4 h-4" />
                    </Button>
                  </Link>
                ))}
                {!searching && searchUsers.length === 0 && (
                  <div className="p-12 text-center">
                    <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
                      <Search className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">No users found</p>
                  </div>
                )}
              </div>
            ) : (
              /* Conversation List */
              <div className="space-y-1">
                {chatsLoading ? (
                  <div className="space-y-2 p-1">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-lg">
                        <div className="w-12 h-12 rounded-full bg-muted animate-pulse" />
                        <div className="flex-1 space-y-2">
                          <div className="h-3 w-24 bg-muted rounded animate-pulse" />
                          <div className="h-2 w-32 bg-muted rounded animate-pulse" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredConversations.length > 0 ? (
                  filteredConversations.map((chat: any) => {
                    const name = getConversationName(chat)
                    const isSelected = selectedConversation?.id === chat.id

                    return (
                      <Card
                        key={chat.id}
                        className={cn(
                          "p-3 mb-1 cursor-pointer transition-all hover:bg-accent border-transparent",
                          isSelected && "bg-accent border-primary"
                        )}
                        onClick={() => setSelectedConversation(chat)}
                      >
                        <div className="flex items-start gap-3">
                          <div className="relative">
                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-2xl">
                              {getChannelEmoji(chat.type)}
                            </div>
                            {chat.isOnline && (
                              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-0.5">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm text-foreground truncate">
                                  {name}
                                </span>
                                {getChannelIcon(chat.type)}
                              </div>
                              <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                                {chat.updatedAt ? new Date(chat.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {chat.latestMessage?.content || 'No messages yet'}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              {chat.members > 0 && (
                                <span className="text-[10px] text-muted-foreground">
                                  {chat.members} members
                                </span>
                              )}
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                {chat.type}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </Card>
                    )
                  })
                ) : (
                  <div className="p-12 text-center">
                    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                      <MessageCircle className="w-8 h-8 text-primary" />
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">No conversations yet</p>
                    <Button variant="link" onClick={() => setModal('chat')} className="text-xs">
                      Start chatting →
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* ── Main Chat Area ── */}
      <div className="flex-1 flex flex-col">
        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="h-16 border-b px-6 flex items-center justify-between bg-card">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-xl">
                  {getChannelEmoji(selectedConversation.type)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold text-foreground">
                      {getConversationName(selectedConversation)}
                    </h2>
                    {getChannelIcon(selectedConversation.type)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {selectedConversation.members || 0} members • {selectedConversation.isOnline ? 'Active now' : 'Offline'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon"><Phone className="w-4 h-4" /></Button>
                <Button variant="ghost" size="icon"><Video className="w-4 h-4" /></Button>
                <Button variant="ghost" size="icon"><UserPlus className="w-4 h-4" /></Button>
                <Button variant="ghost" size="icon" onClick={() => setIsMuted(!isMuted)}>
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </Button>
                <Button variant="ghost" size="icon"><Pin className="w-4 h-4" /></Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => router.push(getConversationHref(selectedConversation))}
                >
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Messages Area */}
            <ScrollArea className="flex-1 p-6">
              <div className="max-w-4xl mx-auto flex flex-col items-center justify-center min-h-[50vh]">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4 text-4xl">
                  {getChannelEmoji(selectedConversation.type)}
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-1">
                  {getConversationName(selectedConversation)}
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {selectedConversation.type === 'channel'
                    ? 'Channel messages will appear here'
                    : selectedConversation.type === 'group'
                    ? 'Group messages will appear here'
                    : 'Messages will appear here'}
                </p>
                <Button
                  variant="outline"
                  onClick={() => router.push(getConversationHref(selectedConversation))}
                >
                  Open full conversation →
                </Button>
              </div>
            </ScrollArea>

            {/* Message Input */}
            <div className="border-t p-4 bg-card">
              <div className="max-w-4xl mx-auto">
                <div className="flex items-end gap-2">
                  <Button variant="ghost" size="icon" className="mb-1">
                    <Plus className="w-5 h-5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="mb-1">
                    <ImageIcon className="w-5 h-5" />
                  </Button>
                  <div className="flex-1 relative">
                    <Input
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder="Type a message..."
                      className="pr-20 rounded-full bg-accent border-0 focus-visible:ring-1"
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7">
                        <Paperclip className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7">
                        <Smile className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="mb-1">
                    <Mic className="w-5 h-5" />
                  </Button>
                  <Button
                    onClick={handleSendMessage}
                    size="icon"
                    className="rounded-full mb-1"
                    disabled={!messageInput.trim()}
                  >
                    <Send className="w-5 h-5" />
                  </Button>
                </div>
                <p className="text-[10px] text-muted-foreground mt-2 text-center">
                  {selectedConversation.type === 'group'
                    ? 'Visible to all group members'
                    : selectedConversation.type === 'channel'
                    ? 'Visible to all channel subscribers'
                    : 'End-to-end encrypted'}
                </p>
              </div>
            </div>
          </>
        ) : (
          /* Empty State */
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <MessageCircle className="w-12 h-12 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">
                Select a conversation
              </h3>
              <p className="text-muted-foreground mb-6">
                Choose a group, channel, or direct message to start chatting
              </p>
              <div className="flex gap-3 justify-center">
                <Button variant="outline" onClick={() => setModal('chat')}>
                  <MessageCircle className="w-4 h-4" /> New Chat
                </Button>
                <Button variant="outline" onClick={() => setModal('group')}>
                  <Users className="w-4 h-4" /> New Group
                </Button>
                <Button variant="outline" onClick={() => setModal('channel')}>
                  <Hash className="w-4 h-4" /> New Channel
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
