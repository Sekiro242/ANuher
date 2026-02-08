import React from "react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { X, Download, ZoomIn } from "lucide-react";

interface ImageLightboxProps {
    src: string;
    children: React.ReactNode;
}

export function ImageLightbox({ src, children }: ImageLightboxProps) {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <div className="cursor-zoom-in active:scale-[0.98] transition-transform duration-200">
                    {children}
                </div>
            </DialogTrigger>
            <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 overflow-hidden bg-black/90 border-none sm:rounded-2xl flex flex-col items-center justify-center">
                <div className="absolute top-4 right-4 z-50 flex items-center gap-2">
                    <a
                        href={src}
                        download
                        className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md transition-colors"
                        title="Download image"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <Download className="w-5 h-5" />
                    </a>
                </div>
                <img
                    src={src}
                    alt="Full size"
                    className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-300"
                />
            </DialogContent>
        </Dialog>
    );
}
