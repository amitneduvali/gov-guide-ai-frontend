"use client"

import React, { useEffect, useRef, useState } from "react"
import { Mic, Speaker, Loader2 } from "lucide-react"

type VoiceControlProps = {
  isListening: boolean
  onToggle: () => void
  isProcessing?: boolean
  isSpeaking?: boolean
}

export function VoiceControl({ isListening, onToggle, isProcessing = false, isSpeaking = false }: VoiceControlProps) {
  const canvasRef = useRef<HTMLDivElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const [bars, setBars] = useState<number[]>(new Array(32).fill(0))

  // init analyser when listening
  useEffect(() => {
    let mounted = true
    async function setup() {
      if (!isListening) return
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext
        const ctx = new AudioContext()
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 256
        const source = ctx.createMediaStreamSource(stream)
        source.connect(analyser)
        audioCtxRef.current = ctx
        analyserRef.current = analyser
        sourceRef.current = source

        const data = new Uint8Array(analyser.frequencyBinCount)

        function draw() {
          if (!mounted) return
          analyser.getByteFrequencyData(data)
          const step = Math.floor(data.length / bars.length)
          const newBars = bars.map((_, i) => {
            let sum = 0
            for (let j = 0; j < step; j++) sum += data[i * step + j] || 0
            const avg = sum / step
            return avg / 255
          })
          setBars(newBars)
          rafRef.current = requestAnimationFrame(draw)
        }

        rafRef.current = requestAnimationFrame(draw)
      } catch (e) {
        // permission denied or no mic
      }
    }

    if (isListening) setup()

    return () => {
      mounted = false
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      try {
        analyserRef.current?.disconnect()
        sourceRef.current?.disconnect()
        audioCtxRef.current?.close()
      } catch (e) {}
      analyserRef.current = null
      sourceRef.current = null
      audioCtxRef.current = null
      setBars(new Array(32).fill(0))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isListening])

  // Accessible button with keyboard support
  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      onToggle()
    }
  }

  return (
    <div className="flex items-center gap-3">
      <div
        role="button"
        tabIndex={0}
        aria-pressed={isListening}
        aria-label={isListening ? "Stop voice input" : "Start voice input"}
        onClick={onToggle}
        onKeyDown={handleKey}
        className={`relative flex h-9 w-9 items-center justify-center rounded-full shadow-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50 ${isListening ? 'bg-white ring-2 ring-primary/30 shadow-lg' : 'bg-card hover:scale-105'}`}
      >
        <span className={`absolute inset-0 rounded-full transition-opacity duration-300 ${isListening ? 'opacity-100' : 'opacity-0'}`} aria-hidden />
        {!isListening && !isProcessing && !isSpeaking && (
          <Mic className="h-4 w-4 text-foreground/90" />
        )}

        {isListening && !isProcessing && !isSpeaking && (
          <div className="flex items-center justify-center w-full h-full pointer-events-none">
            <div ref={canvasRef} className="w-full h-full flex items-end gap-0.5 px-1" aria-hidden>
              {bars.map((v, i) => (
                <div
                  key={i}
                  style={{ height: `${Math.max(4, v * 28)}px`, transition: 'height 120ms linear' }}
                  className="bg-primary/70 rounded-sm w-1"
                />
              ))}
            </div>
          </div>
        )}

        {isProcessing && (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        )}

        {isSpeaking && (
          <Speaker className="h-4 w-4 text-foreground/90" />
        )}
      </div>

      <div className="min-w-[90px] text-left">
        {isListening && !isProcessing && !isSpeaking && (
          <div className="text-xs font-semibold text-foreground">Listening...</div>
        )}
        {isListening && !isProcessing && (
          <div className="text-[11px] text-muted-foreground">Speak now</div>
        )}
        {isProcessing && (
          <div className="text-xs font-semibold text-foreground flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Processing...
          </div>
        )}
        {isSpeaking && (
          <div className="text-xs font-semibold text-foreground flex items-center gap-2">GovGuide AI is speaking...</div>
        )}
      </div>
    </div>
  )
}

export default VoiceControl
