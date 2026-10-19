import React, { useState } from 'react';
import { 
  Play, 
  ExternalLink, 
  Youtube, 
  Video as VideoIcon, 
  X, 
  RotateCcw,
  Film
} from 'lucide-react';
import { cn } from '../lib/utils';

export type VideoPlatform = 'youtube' | 'vimeo' | 'loom' | 'direct';

export interface VideoInfo {
  type: VideoPlatform;
  id: string;
  embedUrl: string;
  thumbnailUrl?: string;
  rawUrl: string;
}

/**
 * Converte timestamp como "1m30s", "90s", "90" para segundos inteiros
 */
function parseTimeStringToSeconds(timeStr?: string): number | null {
  if (!timeStr) return null;
  
  // Apenas números: "90"
  if (/^\d+$/.test(timeStr)) {
    return parseInt(timeStr, 10);
  }

  let totalSeconds = 0;
  const hoursMatch = timeStr.match(/(\d+)h/i);
  const minutesMatch = timeStr.match(/(\d+)m/i);
  const secondsMatch = timeStr.match(/(\d+)s/i);

  if (hoursMatch) totalSeconds += parseInt(hoursMatch[1], 10) * 3600;
  if (minutesMatch) totalSeconds += parseInt(minutesMatch[1], 10) * 60;
  if (secondsMatch) totalSeconds += parseInt(secondsMatch[1], 10);

  return totalSeconds > 0 ? totalSeconds : null;
}

/**
 * Extrai dados e URLs de embed de diferentes serviços de vídeo (YouTube, Vimeo, Loom, arquivos diretos)
 */
export function parseVideoUrl(rawUrl: string): VideoInfo | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const url = rawUrl.trim();

  // 1. YouTube
  // Suporta: youtube.com/watch?v=ID, youtu.be/ID, youtube.com/embed/ID, youtube.com/shorts/ID, youtube.com/live/ID
  const ytMatch = url.match(/(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?|shorts|live)\/|.*[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i);
  if (ytMatch && ytMatch[1]) {
    const videoId = ytMatch[1];
    
    // Extrai timestamp se houver (ex: ?t=120 ou &t=1m20s)
    const timeMatch = url.match(/[?&](?:t|start)=([a-zA-Z0-9]+)/i);
    const startSeconds = timeMatch ? parseTimeStringToSeconds(timeMatch[1]) : null;
    const startParam = startSeconds ? `&start=${startSeconds}` : '';

    return {
      type: 'youtube',
      id: videoId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0${startParam}`,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      rawUrl: url
    };
  }

  // 2. Vimeo
  // Suporta: vimeo.com/ID ou player.vimeo.com/video/ID
  const vimeoMatch = url.match(/(?:vimeo\.com\/|player\.vimeo\.com\/video\/)(\d+)/i);
  if (vimeoMatch && vimeoMatch[1]) {
    const videoId = vimeoMatch[1];
    return {
      type: 'vimeo',
      id: videoId,
      embedUrl: `https://player.vimeo.com/video/${videoId}?autoplay=1`,
      rawUrl: url
    };
  }

  // 3. Loom
  // Suporta: loom.com/share/ID ou loom.com/embed/ID
  const loomMatch = url.match(/loom\.com\/(?:share|embed)\/([a-zA-Z0-9_-]+)/i);
  if (loomMatch && loomMatch[1]) {
    const videoId = loomMatch[1];
    return {
      type: 'loom',
      id: videoId,
      embedUrl: `https://www.loom.com/embed/${videoId}?autoplay=1`,
      rawUrl: url
    };
  }

  // 4. Arquivos diretos de vídeo (.mp4, .webm, .ogg)
  if (/\.(mp4|webm|ogg)($|\?)/i.test(url)) {
    return {
      type: 'direct',
      id: url,
      embedUrl: url,
      rawUrl: url
    };
  }

  return null;
}

/**
 * Verifica rapidamente se uma URL aponta para vídeo
 */
export function isVideoUrl(url?: string | null): boolean {
  if (!url) return false;
  return parseVideoUrl(url) !== null;
}

/**
 * Encontra todas as URLs de vídeo presentes em um texto
 */
export function extractVideoUrls(text: string): string[] {
  if (!text) return [];
  const urlRegex = /(https?:\/\/[^\s<]+[^<.,:;"')\]\s])/g;
  const matches = text.match(urlRegex) || [];
  const validVideos: string[] = [];

  for (const match of matches) {
    if (isVideoUrl(match) && !validVideos.includes(match)) {
      validVideos.push(match);
    }
  }

  return validVideos;
}

export interface VideoPreviewProps {
  key?: React.Key;
  url: string;
  title?: string;
  className?: string;
  defaultPlaying?: boolean;
}

export function VideoPreview({
  url,
  title,
  className,
  defaultPlaying = false
}: VideoPreviewProps) {
  const video = parseVideoUrl(url);
  const [isPlaying, setIsPlaying] = useState(defaultPlaying);
  const [imgLoadError, setImgLoadError] = useState(false);

  if (!video) return null;

  const isYouTube = video.type === 'youtube';

  return (
    <div className={cn("rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-950/90 shadow-lg my-2 group transition-all hover:border-zinc-700", className)}>
      {/* Barra de cabeçalho do card de vídeo */}
      <div className="px-3.5 py-2.5 bg-zinc-900/80 border-b border-zinc-800/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isYouTube ? (
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-red-500/10 border border-red-500/20 text-red-400 font-bold text-xs shrink-0">
              <Youtube className="w-3.5 h-3.5 fill-red-500 text-red-500" />
              YouTube
            </span>
          ) : video.type === 'vimeo' ? (
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-sky-500/10 border border-sky-500/20 text-sky-400 font-bold text-xs shrink-0">
              <Film className="w-3.5 h-3.5 text-sky-400" />
              Vimeo
            </span>
          ) : video.type === 'loom' ? (
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold text-xs shrink-0">
              <VideoIcon className="w-3.5 h-3.5 text-indigo-400" />
              Loom
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold text-xs shrink-0">
              <VideoIcon className="w-3.5 h-3.5 text-emerald-400" />
              Vídeo
            </span>
          )}

          <span className="text-xs font-medium text-zinc-300 truncate" title={title || video.rawUrl}>
            {title || (isYouTube ? "Vídeo da Aula / Material" : video.rawUrl)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isPlaying && (
            <button
              type="button"
              onClick={() => setIsPlaying(false)}
              className="px-2 py-1 text-[11px] font-semibold text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
              title="Recolher player e voltar ao preview"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Miniatura</span>
            </button>
          )}

          <a
            href={video.rawUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-800/80 hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
            title="Abrir vídeo em nova aba"
          >
            <span className="hidden sm:inline">
              {isYouTube ? "Abrir no YouTube" : "Abrir"}
            </span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Área do Player / Thumbnail */}
      <div className="relative aspect-video w-full bg-black overflow-hidden flex items-center justify-center">
        {video.type === 'direct' ? (
          <video
            src={video.embedUrl}
            controls
            preload="metadata"
            className="w-full h-full object-contain"
          />
        ) : isPlaying ? (
          <iframe
            src={video.embedUrl}
            title={title || "Player de Vídeo"}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          /* Visualização de Prévia (Facade) com alta performance */
          <div 
            onClick={() => setIsPlaying(true)}
            className="relative w-full h-full cursor-pointer flex items-center justify-center group/thumb overflow-hidden select-none"
          >
            {/* Imagem de Capa do Vídeo */}
            {video.thumbnailUrl && !imgLoadError ? (
              <img
                src={video.thumbnailUrl}
                alt={title || "Prévia do vídeo"}
                onError={() => setImgLoadError(true)}
                className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform duration-500 opacity-90 group-hover/thumb:opacity-100"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex flex-col items-center justify-center gap-2 text-zinc-600">
                <VideoIcon className="w-12 h-12 text-zinc-700" />
                <span className="text-xs text-zinc-500 font-medium">Prévia de Vídeo</span>
              </div>
            )}

            {/* Gradientes decorativos para legibilidade */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30 group-hover/thumb:via-black/10 transition-colors" />

            {/* Botão Central de Play Pulsante / Vermelho estilizado do YouTube */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className={cn(
                "w-16 h-12 sm:w-20 sm:h-14 rounded-2xl flex items-center justify-center shadow-2xl transition-all duration-300 transform group-hover/thumb:scale-110",
                isYouTube 
                  ? "bg-red-600 group-hover/thumb:bg-red-500 shadow-red-600/40 text-white" 
                  : "bg-emerald-500 group-hover/thumb:bg-emerald-400 shadow-emerald-500/30 text-zinc-950"
              )}>
                <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current translate-x-0.5" />
              </div>
            </div>

            {/* Aviso no canto inferior */}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white/90 text-xs pointer-events-none">
              <span className="bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-md text-[11px] font-medium border border-white/10">
                ▶ Clique para assistir no Feed
              </span>
              {isYouTube && (
                <span className="bg-red-600/90 text-white px-2 py-0.5 rounded text-[10px] font-bold tracking-wider">
                  HD
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
