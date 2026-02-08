import { Message } from "@shared/schema";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { ImageLightbox } from "./ImageLightbox";
import { Reply, CornerDownRight } from "lucide-react";

interface ChatBubbleProps {
  message: Message;
  isMe: boolean;
  repliedMessage?: Message;
  onReply?: (message: Message) => void;
}

export function ChatBubble({ message, isMe, repliedMessage, onReply }: ChatBubbleProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "flex w-full mb-3 group",
        isMe ? "justify-end" : "justify-start"
      )}
    >
      <div className={cn(
        "flex flex-col max-w-[85%] md:max-w-[70%]",
        isMe ? "items-end" : "items-start"
      )}>
        {/* Reply Action Trigger */}
        <button
          onClick={() => onReply?.(message)}
          className={cn(
            "opacity-0 group-hover:opacity-100 transition-opacity bg-muted/50 p-1.5 rounded-full hover:bg-muted mb-1",
            isMe ? "mr-1" : "ml-1"
          )}
        >
          <Reply className="w-3.5 h-3.5 text-muted-foreground" />
        </button>

        <div
          className={cn(
            "rounded-2xl px-4 py-2.5 shadow-sm relative overflow-hidden",
            isMe
              ? "bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-white rounded-tr-sm shadow-indigo-500/20 shadow-lg"
              : "glass-card text-foreground rounded-tl-sm dark:bg-white/5"
          )}
        >
          {/* Shadow/Glow effect for me */}
          {isMe && <div className="absolute inset-0 bg-white/10 opacity-0 hover:opacity-100 transition-opacity pointer-events-none" />}

          {/* Replied Message Preview */}
          {repliedMessage && (
            <div className={cn(
              "mb-2 p-2 rounded-lg text-xs flex items-start gap-2 border-l-2 truncate max-w-full",
              isMe
                ? "bg-black/20 border-white/40 text-white/90"
                : "bg-muted/50 border-primary/50 text-muted-foreground"
            )}>
              <CornerDownRight className="w-3 h-3 mt-0.5 shrink-0" />
              <div className="truncate">
                <span className="font-bold block mb-0.5">
                  {repliedMessage.senderId === message.senderId ? "You" : "Reply"}
                </span>
                <p className="truncate opacity-80">
                  {repliedMessage.imageUrl ? "📷 Photo" : repliedMessage.content}
                </p>
              </div>
            </div>
          )}

          {message.imageUrl && (
            <div className="mb-2 rounded-xl overflow-hidden shadow-inner bg-black/5 dark:bg-white/5">
              <ImageLightbox src={message.imageUrl}>
                <img
                  src={message.imageUrl}
                  alt="Shared image"
                  className="w-full h-auto object-cover max-h-72 hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                />
              </ImageLightbox>
            </div>
          )}

          {message.content && (
            <p className="whitespace-pre-wrap leading-relaxed break-words text-[15px]">
              {message.content}
            </p>
          )}

          <div
            className={cn(
              "text-[10px] mt-1 flex justify-end items-center opacity-60",
              isMe ? "text-white" : "text-muted-foreground"
            )}
          >
            {format(new Date(message.createdAt), "HH:mm")}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
