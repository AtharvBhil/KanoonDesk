"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Pause, Play, Square, Volume2 } from "lucide-react";
import {
  LANGUAGE_SPEECH_LOCALES,
  SUPPORTED_LANGUAGES,
} from "@/lib/legal_knowledge";
import {
  prepareTextForSpeech,
  splitTextIntoSpeechChunks,
} from "@/lib/speech_utils";
import type { AppLanguage, UIStrings } from "@/lib/i18n";

interface ReadAloudButtonProps {
  text: string;
  language: AppLanguage | string;
  userApiKey: string;
  t: UIStrings["tts"];
  audioFallbackError?: string;
  onError?: (err: { message: string; requiresApiKey?: boolean }) => void;
  variant?: "primary" | "outline";
}

type PlaybackMode = "idle" | "loading" | "playing" | "paused";

export default function ReadAloudButton({
  text,
  language,
  userApiKey,
  t,
  audioFallbackError,
  onError,
  variant = "outline",
}: ReadAloudButtonProps) {
  const chunks = useMemo(() => {
    const clean = prepareTextForSpeech(text);
    return splitTextIntoSpeechChunks(clean, 700);
  }, [text]);

  const langLabel = SUPPORTED_LANGUAGES[language] ?? language;

  const [mode, setMode] = useState<PlaybackMode>("idle");
  const [currentPart, setCurrentPart] = useState(0);
  const [usingBrowserFallback, setUsingBrowserFallback] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sessionIdRef = useRef(0);
  const abortControllersRef = useRef<Set<AbortController>>(new Set());
  const blobUrlsRef = useRef<Map<number, string>>(new Map());
  const inflightRef = useRef<Map<number, Promise<string>>>(new Map());

  const revokeAllAudio = useCallback(() => {
    for (const url of blobUrlsRef.current.values()) {
      URL.revokeObjectURL(url);
    }
    blobUrlsRef.current.clear();
    inflightRef.current.clear();
  }, []);

  const stopPlayback = useCallback(() => {
    sessionIdRef.current += 1;
    for (const controller of abortControllersRef.current) {
      controller.abort();
    }
    abortControllersRef.current.clear();
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setMode("idle");
    setCurrentPart(0);
    setUsingBrowserFallback(false);
  }, []);

  // Reset and free cached audio URLs when source text or language changes
  useEffect(() => {
    stopPlayback();
    revokeAllAudio();
  }, [text, language, stopPlayback, revokeAllAudio]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPlayback();
      revokeAllAudio();
    };
  }, [stopPlayback, revokeAllAudio]);

  const fetchChunkAudioUrl = useCallback(
    async (chunkIdx: number, sessionId: number): Promise<string> => {
      const existingUrl = blobUrlsRef.current.get(chunkIdx);
      if (existingUrl) return existingUrl;

      const existingPromise = inflightRef.current.get(chunkIdx);
      if (existingPromise) return existingPromise;

      const promise = (async () => {
        const controller = new AbortController();
        abortControllersRef.current.add(controller);
        const timer = setTimeout(() => controller.abort(), 35000);

        try {
          const res = await fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: chunks[chunkIdx],
              language,
              apiKey: userApiKey || null,
            }),
            signal: controller.signal,
          });

          if (!res.ok) {
            let errMsg = "Audio generation failed.";
            let requiresApiKey = false;
            try {
              const data = await res.json();
              errMsg = data.error || errMsg;
              requiresApiKey = Boolean(data.requiresApiKey);
            } catch {
              // ignore non-JSON error
            }
            const err = new Error(errMsg) as Error & {
              requiresApiKey?: boolean;
            };
            err.requiresApiKey = requiresApiKey;
            throw err;
          }

          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          if (sessionIdRef.current !== sessionId) {
            // Still safe to keep cached if text didn't change, but store cleanly
            blobUrlsRef.current.set(chunkIdx, url);
            return url;
          }
          blobUrlsRef.current.set(chunkIdx, url);
          return url;
        } finally {
          clearTimeout(timer);
          abortControllersRef.current.delete(controller);
          inflightRef.current.delete(chunkIdx);
        }
      })();

      inflightRef.current.set(chunkIdx, promise);
      return promise;
    },
    [chunks, language, userApiKey]
  );

  const startBrowserSpeechFallback = useCallback(
    (startIndex: number, sessionId: number): boolean => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return false;
      }
      const synth = window.speechSynthesis;
      const bcp47 = LANGUAGE_SPEECH_LOCALES[language] ?? "en-IN";
      const voices = synth.getVoices();
      const baseLang = bcp47.split("-")[0];
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase() === bcp47.toLowerCase()) ||
        (baseLang === "en"
          ? voices.find(
              (v) =>
                v.lang.toLowerCase().startsWith("en") &&
                /india|indian/i.test(v.name)
            )
          : undefined) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(baseLang));

      // On browsers without a regional voice pack for non-English scripts, don't mumble unreadable text silently
      if (!matchedVoice && baseLang !== "en") {
        return false;
      }

      synth.cancel();
      setUsingBrowserFallback(true);

      const speakIndex = (idx: number) => {
        if (sessionIdRef.current !== sessionId) return;
        if (idx >= chunks.length) {
          setMode("idle");
          setCurrentPart(0);
          setUsingBrowserFallback(false);
          return;
        }
        setCurrentPart(idx + 1);
        setMode("playing");

        const utter = new SpeechSynthesisUtterance(chunks[idx]);
        utter.lang = bcp47;
        utter.rate = 1.0; // Normal steady reading speed
        utter.pitch = 1.0;
        if (matchedVoice) utter.voice = matchedVoice;

        utter.onend = () => {
          if (sessionIdRef.current === sessionId) {
            speakIndex(idx + 1);
          }
        };
        utter.onerror = () => {
          if (sessionIdRef.current === sessionId) {
            stopPlayback();
          }
        };
        synth.speak(utter);
      };

      speakIndex(startIndex);
      return true;
    },
    [chunks, language, stopPlayback]
  );

  const playChunkAt = useCallback(
    async (chunkIdx: number, sessionId: number) => {
      if (sessionIdRef.current !== sessionId) return;
      if (chunkIdx >= chunks.length) {
        setMode("idle");
        setCurrentPart(0);
        return;
      }

      setCurrentPart(chunkIdx + 1);
      if (!blobUrlsRef.current.has(chunkIdx)) {
        setMode("loading");
      }

      try {
        const audioUrl = await fetchChunkAudioUrl(chunkIdx, sessionId);
        if (sessionIdRef.current !== sessionId) return;

        // Prefetch next chunk in the background for seamless continuous reading
        if (chunkIdx + 1 < chunks.length && !blobUrlsRef.current.has(chunkIdx + 1)) {
          fetchChunkAudioUrl(chunkIdx + 1, sessionId).catch(() => {
            // background prefetch errors handled when that chunk plays
          });
        }

        const audio = audioRef.current;
        if (!audio) return;

        audio.onended = () => {
          if (sessionIdRef.current === sessionId) {
            playChunkAt(chunkIdx + 1, sessionId);
          }
        };
        audio.onerror = () => {
          if (sessionIdRef.current === sessionId) {
            stopPlayback();
          }
        };

        audio.src = audioUrl;
        audio.defaultPlaybackRate = 1.0;
        audio.playbackRate = 1.0; // Normal clear reading speed
        await audio.play();
        if (sessionIdRef.current === sessionId) {
          setMode("playing");
        }
      } catch (err) {
        if (sessionIdRef.current !== sessionId) return;
        const isAbort = err instanceof Error && err.name === "AbortError";
        if (isAbort) return;

        // Attempt native browser SpeechSynthesis fallback if device supports the language
        if (startBrowserSpeechFallback(chunkIdx, sessionId)) {
          return;
        }

        const typedErr = err as Error & { requiresApiKey?: boolean };
        stopPlayback();
        onError?.({
          message:
            typedErr.message ||
            audioFallbackError ||
            "Could not play audio. Please check your Gemini API key or internet connection.",
          requiresApiKey: Boolean(typedErr.requiresApiKey),
        });
      }
    },
    [
      audioFallbackError,
      chunks.length,
      fetchChunkAudioUrl,
      onError,
      startBrowserSpeechFallback,
      stopPlayback,
    ]
  );

  const handleStart = () => {
    if (chunks.length === 0) return;
    sessionIdRef.current += 1;
    const sid = sessionIdRef.current;

    // Synchronously prime the <audio> element on user tap (required by iOS Safari / Android mobile browsers)
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.load();
    }

    setUsingBrowserFallback(false);
    playChunkAt(0, sid);
  };

  const handlePauseOrResume = async () => {
    if (usingBrowserFallback && typeof window !== "undefined" && "speechSynthesis" in window) {
      if (mode === "playing") {
        window.speechSynthesis.pause();
        setMode("paused");
      } else if (mode === "paused") {
        window.speechSynthesis.resume();
        setMode("playing");
      }
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;
    if (mode === "playing") {
      audio.pause();
      setMode("paused");
    } else if (mode === "paused") {
      audio.playbackRate = 1.0;
      await audio.play();
      setMode("playing");
    }
  };

  if (chunks.length === 0) return null;

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <audio ref={audioRef} playsInline preload="auto" className="hidden" />

      {mode === "idle" ? (
        <button
          type="button"
          onClick={handleStart}
          className={`${
            variant === "primary" ? "btn-navy" : "btn-outline"
          } inline-flex h-[40px] items-center gap-2 rounded-lg px-4 text-xs sm:text-sm font-medium cursor-pointer`}
        >
          <Volume2 size={15} aria-hidden="true" />
          <span>{t.readAloud}</span>
        </button>
      ) : (
        <div
          role="status"
          aria-live="polite"
          className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-[#182D4F]/25 bg-[#F4F6FA] px-2.5 py-1.5"
        >
          {mode === "loading" ? (
            <span className="inline-flex items-center gap-1.5 px-1.5 text-xs font-medium text-[#182D4F]">
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              <span>{t.generatingAudio}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={handlePauseOrResume}
              className="inline-flex h-[28px] items-center gap-1.5 rounded-md bg-[#182D4F] px-2.5 text-xs font-medium text-white hover:bg-[#10203A] cursor-pointer"
            >
              {mode === "playing" ? (
                <Pause size={12} aria-hidden="true" />
              ) : (
                <Play size={12} aria-hidden="true" />
              )}
              <span>{mode === "playing" ? t.pause : t.resume}</span>
            </button>
          )}

          <button
            type="button"
            onClick={stopPlayback}
            className="inline-flex h-[28px] items-center gap-1 rounded-md border border-[#DCD9D0] bg-white px-2.5 text-xs font-medium text-[#374151] hover:bg-[#F3F1EB] cursor-pointer"
          >
            <Square size={11} aria-hidden="true" />
            <span>{t.stop}</span>
          </button>

          <span className="px-1 text-[0.72rem] font-medium text-[#374151]">
            {mode === "paused"
              ? t.pausedStatus
              : t.playingStatus(currentPart || 1, chunks.length, langLabel)}
          </span>

          {usingBrowserFallback && (
            <span className="text-[0.68rem] text-[#525A65]">
              ({t.browserFallbackNote})
            </span>
          )}
        </div>
      )}
    </div>
  );
}
