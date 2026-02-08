import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

const HEART_EMOJIS = ["❤️", "💖", "💘", "💝", "💕"];
const PARTY_EMOJIS = ["🎉", "🎊", "🥳", "🎈", "🎈"];
const FIRE_EMOJIS = ["🔥", "💥", "⚡", "☄️", "🧨"];

const EMOJI_MAP: Record<string, string[]> = {
    "wow": ["😮", "✨", "🌟", "💫", "💎"],
    "🎉": PARTY_EMOJIS,
    "congrats": PARTY_EMOJIS,
    "love": HEART_EMOJIS,
    "ily": HEART_EMOJIS,
    "ilyt": HEART_EMOJIS,
    "ilym": HEART_EMOJIS,
    "ly": HEART_EMOJIS,
    "love you": HEART_EMOJIS,
    "🔥": FIRE_EMOJIS,
    "lit": FIRE_EMOJIS,
    "🚀": ["🚀", "👨‍🚀", "🛸", "🌍", "🌕"],
};

const KEYWORDS = Object.keys(EMOJI_MAP);

interface EmojiInstance {
    id: number;
    emoji: string;
    x: number;
    size: number;
    duration: number;
}

export function useMagicTriggers() {
    const [activeEmojis, setActiveEmojis] = useState<EmojiInstance[]>([]);

    const trigger = useCallback((text: string) => {
        const lowerText = text.toLowerCase();
        const match = KEYWORDS.find(kw => lowerText.includes(kw));

        if (match) {
            const emojis = EMOJI_MAP[match];
            const newBatch: EmojiInstance[] = Array.from({ length: 20 }).map((_, i) => ({
                id: Date.now() + i,
                emoji: emojis[Math.floor(Math.random() * emojis.length)],
                x: Math.random() * 100, // percentage
                size: Math.random() * 20 + 20, // px
                duration: Math.random() * 2 + 2, // seconds
            }));

            setActiveEmojis(prev => [...prev, ...newBatch]);

            // Cleanup batch after longest duration
            setTimeout(() => {
                setActiveEmojis(prev => prev.filter(e => !newBatch.find(nb => nb.id === e.id)));
            }, 4000);
        }
    }, []);

    return { activeEmojis, trigger };
}

export function EmojiShower({ activeEmojis }: { activeEmojis: EmojiInstance[] }) {
    const AP = AnimatePresence as any;
    return (
        <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden">
            <AP>
                {activeEmojis.map((e) => (
                    <motion.div
                        key={e.id}
                        initial={{ y: "110vh", x: `${e.x}vw`, opacity: 0, scale: 0 }}
                        animate={{
                            y: "-10vh",
                            opacity: [0, 1, 1, 0],
                            scale: [0, 1.2, 1, 0.8],
                            rotate: Math.random() * 360
                        }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: e.duration, ease: "easeOut" }}
                        style={{
                            position: "absolute",
                            fontSize: e.size,
                            left: 0,
                            top: 0
                        }}
                    >
                        {e.emoji}
                    </motion.div>
                ))}
            </AP>
        </div>
    );
}
