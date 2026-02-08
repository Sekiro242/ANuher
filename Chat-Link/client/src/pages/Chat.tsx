import { useState, useRef, useEffect, useMemo } from "react";
import { useParams, Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useSocket } from "@/hooks/use-socket";
import { useMessages, useUsers, useUploadImage } from "@/hooks/use-chat";
import { ChatBubble } from "@/components/ChatBubble";
import { Avatar } from "@/components/Avatar";
import { useMagicTriggers, EmojiShower } from "@/components/MagicReactions";
import {
  Loader2, Send, Image as ImageIcon, ArrowLeft,
  LogOut, Phone, Video, Search, MessageCircle,
  Moon, Sun, X, CornerDownRight, Camera, Flame
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";
import { User, Message } from "@shared/schema";
import { motion } from "framer-motion";
import { format } from "date-fns";

export default function Chat() {
  const { friendId: friendIdStr } = useParams();
  const friendId = friendIdStr ? parseInt(friendIdStr) : null;

  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth < 768 : false);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const showSidebar = !isMobile || !friendId;
  const showChat = !isMobile || !!friendId;
  const { activeEmojis, trigger } = useMagicTriggers();

  return (
    <div className="flex h-screen bg-background overflow-hidden bg-vibey transition-colors duration-500">
      <EmojiShower activeEmojis={activeEmojis} />
      {showSidebar && <Sidebar activeId={friendId} />}
      {showChat && <ChatArea friendId={friendId} triggerMagic={trigger} />}
    </div>
  );
}

function Sidebar({ activeId }: { activeId: number | null }) {
  const { user, logout, updateAvatar } = useAuth();
  const { data: users, isLoading, error } = useUsers();
  const [searchQuery, setSearchQuery] = useState("");
  const { theme, setTheme } = useTheme();
  const uploadImage = useUploadImage();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const { url } = await uploadImage.mutateAsync(file);
        await updateAvatar(url);
      } catch (err) {
        console.error("Failed to upload avatar:", err);
      }
    }
  };

  const filteredUsers = useMemo(() => {
    if (!users) return [];

    const currentUserId = user?.id ? Number(user.id) : null;
    console.log("[Sidebar] Filtering for currentUserId:", currentUserId);

    const result = (users as any[]).filter((u: User) => {
      const otherId = Number(u.id);
      const isMe = otherId === currentUserId;
      const matchesSearch = u.username.toLowerCase().includes(searchQuery.toLowerCase());

      if (isMe) console.log("[Sidebar] Skipping self:", u.username);
      return !isMe && matchesSearch;
    });

    console.log("[Sidebar] Filtered result count:", result.length);
    return result;
  }, [users, user, searchQuery]);

  return (
    <div className="w-full md:w-80 lg:w-96 border-r border-border bg-white/50 dark:bg-black/20 backdrop-blur-xl flex flex-col h-full z-10">
      <div className="p-4 border-b border-primary/10 flex items-center justify-between bg-primary/5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div
            className="relative group cursor-pointer"
            onClick={handleAvatarClick}
          >
            <Avatar
              name={user?.username || "?"}
              src={user?.avatar}
              className="border-2 border-primary/20 transition-transform group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="w-4 h-4 text-white" />
            </div>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              onChange={handleFileChange}
            />
          </div>
          <div>
            <h2 className="font-bold text-lg tracking-tight">{user?.username}</h2>
            <p className="text-xs text-muted-foreground">My Profile</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="p-2.5 rounded-xl hover:bg-primary/10 text-muted-foreground hover:text-primary transition-all active:scale-95"
            title="Toggle Theme"
          >
            {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button
            onClick={logout}
            className="p-2.5 rounded-xl hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all active:scale-95"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="p-4 border-b border-border/50">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search friends..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-muted/30 border-2 border-transparent focus:border-primary/20 focus:bg-white/50 dark:focus:bg-black/30 transition-all outline-none text-sm"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-none">
        {error && (
          <div className="p-4 bg-destructive/10 text-destructive text-xs rounded-xl mb-2">
            Error loading users: {error.message}
          </div>
        )}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-40 space-y-4">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : filteredUsers.map((u: User) => (
          <Link
            key={u.id}
            href={`/chat/${u.id}`}
            className={cn(
              "flex items-center gap-4 p-3.5 rounded-2xl transition-all duration-300 group",
              activeId === u.id
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                : "hover:bg-primary/5 active:scale-[0.98]"
            )}
          >
            <div className="relative">
              <Avatar
                name={u.username}
                src={u.avatar}
                size="md"
                className={cn(activeId === u.id ? "ring-2 ring-white/50" : "")}
              />
              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white dark:border-gray-900 rounded-full"></span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-baseline">
                <p className={`font-semibold truncate ${activeId === u.id ? 'text-primary' : ''}`}>
                  {u.username}
                </p>
                {(u as any).lastMessageAt && (
                  <span className="text-[10px] text-muted-foreground whitespace-nowrap ml-2">
                    {format(new Date((u as any).lastMessageAt), "HH:mm")}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground truncate">
                  {activeId === u.id ? "Chatting now..." : (u as any).lastMessageAt ? "Active now" : "No messages yet"}
                </p>
                {(u as any).streak > 0 && (
                  <div className="flex items-center gap-0.5 text-orange-500 animate-pulse">
                    <Flame className="w-3.5 h-3.5 fill-current" />
                    <span className="text-[10px] font-bold">{(u as any).streak}</span>
                  </div>
                )}
              </div>
            </div>
          </Link>
        ))}

        {!isLoading && filteredUsers.length === 0 && (
          <div className="text-center p-8 text-muted-foreground opacity-50">
            <MessageCircle className="w-12 h-12 mx-auto mb-3" />
            <p className="text-sm font-medium">No one here yet</p>
          </div>
        )}
      </div>
    </div >
  );
}

function ChatArea({ friendId, triggerMagic }: { friendId: number | null, triggerMagic: (text: string) => void }) {
  const { user } = useAuth();
  const { sendMessage, sendTypingStatus, typingUsers } = useSocket();
  const { data: messages, isLoading } = useMessages(friendId!);

  useEffect(() => {
    if (messages && messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.content) {
        triggerMagic(lastMsg.content);
      }
    }
  }, [messages, triggerMagic]);
  const { data: users } = useUsers();
  const uploadMutation = useUploadImage();
  const [, setLocation] = useLocation();

  const [inputValue, setInputValue] = useState("");
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const friend = users?.find(u => u.id === friendId);

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!inputValue.trim() && !uploadMutation.isPending) || !friendId) return;

    sendMessage(friendId, inputValue, undefined, replyTo?.id);
    setInputValue("");
    setReplyTo(null);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !friendId) return;

    try {
      const { url } = await uploadMutation.mutateAsync(file);
      sendMessage(friendId, undefined, url, replyTo?.id);
      setReplyTo(null);
    } catch (error) {
      console.error("Failed to upload image", error);
    }
  };

  if (!friendId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-vibey">
        <div className="w-28 h-28 bg-primary/10 rounded-[2.5rem] flex items-center justify-center mb-8 rotate-12 animate-pulse">
          <MessageCircle className="w-12 h-12 text-primary -rotate-12" />
        </div>
        <h2 className="text-3xl font-black text-foreground mb-3 text-glow">Chat-Link</h2>
        <p className="text-muted-foreground max-w-xs text-sm leading-relaxed">
          Stay connected with your best friends in real-time. Pick a chat to start vibing.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full relative">
      <div className="h-20 glass dark:bg-black/40 border-b border-border/50 flex items-center justify-between px-4 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setLocation("/")}
            className="md:hidden p-2.5 -ml-1 rounded-xl hover:bg-muted transition-all active:scale-90"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="relative">
            <Avatar
              name={friend?.username || "?"}
              src={friend?.avatar}
              size="md"
              className="ring-2 ring-primary/20"
            />
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white dark:border-gray-900 rounded-full shadow-sm"></span>
          </div>

          <div>
            <h3 className="font-bold text-base leading-tight">{friend?.username || "Loading..."}</h3>
            {typingUsers[friendId] ? (
              <span className="text-[10px] text-primary animate-pulse font-bold tracking-wider uppercase">Typing...</span>
            ) : (
              <span className="text-[10px] text-green-500 font-bold tracking-wider uppercase">Online</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button className="p-2.5 rounded-xl hover:bg-primary/10 text-primary transition-all active:scale-95">
            <Phone className="w-5 h-5" />
          </button>
          <button className="p-2.5 rounded-xl hover:bg-primary/10 text-primary transition-all active:scale-95">
            <Video className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:px-8 space-y-2 scrollbar-none pb-24">
        {isLoading ? (
          <div className="flex justify-center p-12">
            <Loader2 className="w-10 h-10 animate-spin text-primary opacity-50" />
          </div>
        ) : (
          (messages as Message[])?.map((msg: Message) => (
            <ChatBubble
              key={msg.id}
              message={msg}
              isMe={msg.senderId === user?.id}
              repliedMessage={(messages as Message[]).find((m: Message) => m.id === msg.replyToId)}
              onReply={setReplyTo}
            />
          ))
        )}
        <div ref={bottomRef} className="h-10" />
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background/90 to-transparent pt-10 z-20">
        <div className="max-w-4xl mx-auto">
          {replyTo && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-muted dark:bg-black/40 backdrop-blur-md rounded-t-2xl p-3 border-x border-t border-border flex items-center justify-between"
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="w-1 h-8 bg-primary rounded-full shrink-0" />
                <div className="overflow-hidden">
                  <span className="text-[10px] font-bold text-primary block truncate">
                    Replying to {replyTo.senderId === user?.id ? "yourself" : friend?.username}
                  </span>
                  <p className="text-xs text-muted-foreground truncate italic">
                    {replyTo.imageUrl ? "📷 Photo" : replyTo.content}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setReplyTo(null)}
                className="p-1.5 hover:bg-muted-foreground/10 rounded-full transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}

          <form
            onSubmit={handleSend}
            className={cn(
              "flex items-end gap-2 p-2 bg-white dark:bg-black/60 shadow-2xl border border-border transition-all duration-300",
              replyTo ? "rounded-b-2xl" : "rounded-3xl"
            )}
          >
            <input
              type="file"
              accept="image/*"
              className="hidden"
              ref={fileInputRef}
              onChange={handleFileSelect}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-3.5 rounded-2xl bg-muted/50 text-muted-foreground hover:bg-primary/10 hover:text-primary transition-all active:scale-90 shrink-0"
              title="Upload image"
            >
              {uploadMutation.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <ImageIcon className="w-5 h-5" />
              )}
            </button>

            <div className="flex-1 relative">
              <input
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  if (!isTyping) {
                    setIsTyping(true);
                    sendTypingStatus(friendId, true);
                  }

                  if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
                  typingTimeoutRef.current = setTimeout(() => {
                    setIsTyping(false);
                    sendTypingStatus(friendId, false);
                  }, 2000);
                }}
                placeholder="Message..."
                className="w-full px-4 py-3.5 bg-transparent border-none focus:ring-0 outline-none text-[15px] font-medium placeholder:text-muted-foreground/50"
              />
            </div>

            <button
              type="submit"
              disabled={!inputValue.trim() && !uploadMutation.isPending}
              className="p-3.5 rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 transition-all duration-300 disabled:opacity-30 disabled:translate-y-0 shrink-0"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
