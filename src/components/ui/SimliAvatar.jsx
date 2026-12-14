'use client'

import React, { useEffect, useRef, useState } from 'react'

// ─── Face IDs from https://docs.simli.com/api-reference/preset-faces (Trinity-2 Standard) ─
// Visually matched to each patient's documented age, sex, and ethnicity.
// Active fallback defaults ('14c60d62...' Anna / 'cace3ef7...') are used only if a preset fails.

const FACE_OLDER_WHITE_MAN   = '3bad681f-1b4a-4507-bc54-fbc675c191b7'  // Victor — gray hair & beard, ~60s–70s M
const FACE_MID_WHITE_MAN     = '9fcd5739-bf66-49a5-b525-d02d7f0bc2fc'  // Hank — glasses, ~50s M
const FACE_YOUNG_WHITE_MAN   = 'a36d66df-a23d-4569-996b-d0e990019857'  // Lukas — ~30s–40s White M
const FACE_HISP_MAN          = '99767950-9d68-4783-a305-9118006d3363'  // Mateo — ~30s–40s Hispanic M
const FACE_BLACK_MAN         = 'c1cf7312-5b70-454b-a3c2-a0b0b7e32caf'  // Fred — Black M
const FACE_ASIAN_MAN         = '03ce3ee8-db97-4150-a333-8f643d48fee9'  // Daniel — East Asian M

const FACE_OLDER_WOMAN       = '1d032d8b-0cff-4156-9f0d-f001f0738d9c'  // Margaret — silver hair & glasses, ~65–70s F
const FACE_MID_WHITE_WOMAN   = '99126e69-c224-404c-9aed-80805c1c9a94'  // Sophie — blonde, ~50s White F
const FACE_YOUNG_WHITE_WOMAN = 'c060fe44-9b14-43e8-b92c-83a0e230db11'  // Kate — brunette, ~30s White F
const FACE_MID_HISP_WOMAN    = '5a83913c-411b-4afd-8432-b7d685e2aee6'  // Claire — ~45–55 Hispanic/brunette F
const FACE_ADULT_HISP_WOMAN  = 'a6d08e06-038a-4b32-84ae-b02e0f0f1140'  // Zahra — ~35–42 Hispanic/olive F
const FACE_BLACK_WOMAN       = 'f735e62c-dce7-4c0b-8e85-1c7e21774c45'  // Sara — Black F
const FACE_ASIAN_WOMAN       = '084479bf-de7c-4df0-8d9c-5484193ecd27'  // Mei — East Asian F
const FACE_ANNA_DEFAULT      = '14c60d62-6ebf-424d-b626-1f4f91c33b04'  // Anna — Trinity-2 default F
const FACE_DEFAULT           = 'cace3ef7-a4c4-425d-a8cf-a5358eb0c427'  // verified legacy fallback

const FACE_MAP = {
  // Week 1
  'maria gonzalez':       FACE_MID_HISP_WOMAN,     // 54 F Hispanic / Latina
  'james wilson':         FACE_OLDER_WHITE_MAN,    // 62 M White
  'linda martinez':       FACE_OLDER_WOMAN,        // 68 F Hispanic / Latina

  // Week 2
  'michael turner':       FACE_MID_WHITE_MAN,      // 58 M Non-Hispanic White
  'angela rodriguez':     FACE_OLDER_WOMAN,        // 66 F Hispanic / Latina
  'david chen':           FACE_ASIAN_MAN,          // 62 M East Asian

  // Week 3
  'sarah thompson':       FACE_YOUNG_WHITE_WOMAN,  // 34 F White
  'robert "bob" jenkins': FACE_OLDER_WHITE_MAN,    // 67 M White
  'bob jenkins':          FACE_OLDER_WHITE_MAN,    // 67 M White
  'robert jenkins':       FACE_OLDER_WHITE_MAN,    // 76 M White (W4)
  'maria thompson':       FACE_OLDER_WOMAN,        // 69 F Hispanic

  // Week 4
  'michael thompson':     FACE_MID_WHITE_MAN,      // 58 M White
  'angela brooks':        FACE_BLACK_WOMAN,        // 64 F Black

  // Week 5
  'sarah mitchell':       FACE_MID_WHITE_WOMAN,    // 54 F White
  'jessica ramirez':      FACE_ADULT_HISP_WOMAN,   // 42 F Hispanic / Latina
  'david carter':         FACE_MID_WHITE_MAN,      // 51 M White
}
const DEFAULT_FACE = FACE_DEFAULT

function resolveByDemographics(patient) {
  const age = Number(patient?.age) || 50
  const sex = (patient?.sex || '').toLowerCase()
  const eth = (patient?.ethnicity || '').toLowerCase()
  const isMale = sex === 'male' || sex === 'm'
  const isAsian = /asian/.test(eth)
  const isBlack = /black|african/.test(eth)
  const isHisp = /hispanic|latina|latino/.test(eth)

  if (isMale) {
    if (isAsian) return FACE_ASIAN_MAN
    if (isBlack) return FACE_BLACK_MAN
    if (age >= 62) return FACE_OLDER_WHITE_MAN
    if (isHisp) return FACE_HISP_MAN
    if (age < 42) return FACE_YOUNG_WHITE_MAN
    return FACE_MID_WHITE_MAN
  }

  if (isBlack) return FACE_BLACK_WOMAN
  if (isAsian) return FACE_ASIAN_WOMAN
  if (age >= 65) return FACE_OLDER_WOMAN
  if (isHisp) return age >= 48 ? FACE_MID_HISP_WOMAN : FACE_ADULT_HISP_WOMAN
  if (age >= 45) return FACE_MID_WHITE_WOMAN
  return FACE_YOUNG_WHITE_WOMAN
}

function getFaceId(patientName, patient) {
  if (patientName) {
    const mapped = FACE_MAP[patientName.toLowerCase()]
    if (mapped) return mapped
  }
  if (patient) return resolveByDemographics(patient)
  return DEFAULT_FACE
}

function getFallbackFaceIds(patientName, faceId, patient) {
  const sex = (patient?.sex || '').toLowerCase()
  const isMale = sex === 'male' || sex === 'm' ||
    [FACE_OLDER_WHITE_MAN, FACE_MID_WHITE_MAN, FACE_YOUNG_WHITE_MAN, FACE_HISP_MAN, FACE_BLACK_MAN, FACE_ASIAN_MAN].includes(faceId) ||
    /james|michael|david|robert|bob/i.test(patientName || '')
  return isMale
    ? [FACE_MID_WHITE_MAN, FACE_OLDER_WHITE_MAN, FACE_YOUNG_WHITE_MAN, FACE_DEFAULT, FACE_ANNA_DEFAULT]
    : [FACE_MID_WHITE_WOMAN, FACE_OLDER_WOMAN, FACE_ANNA_DEFAULT, FACE_DEFAULT]
}

// ─── Decode MP3 ArrayBuffer → mono Uint8Array of Int16 PCM at 16 kHz ─────────
async function mp3ToPcm16(mp3ArrayBuffer) {
  const audioCtx = new AudioContext({ sampleRate: 16000 })
  const decoded = await audioCtx.decodeAudioData(mp3ArrayBuffer)
  const raw = decoded.numberOfChannels > 1
    ? decoded.getChannelData(0).map((l, i) => (l + decoded.getChannelData(1)[i]) / 2)
    : decoded.getChannelData(0)
  const pcm16 = new Int16Array(raw.length)
  for (let i = 0; i < raw.length; i++) {
    pcm16[i] = Math.round(Math.max(-1, Math.min(1, raw[i])) * 32767)
  }
  await audioCtx.close()
  return new Uint8Array(pcm16.buffer)
}

// ─── SimliAvatar ──────────────────────────────────────────────────────────────
// Uses onMount(api) callback to expose { speakText, stop } to the parent.
// This avoids forwardRef issues with next/dynamic.
export function SimliAvatar({ patientName, patient, isSpeaking, onReady, onError, onMount }) {
  const videoRef = useRef(null)
  const audioRef = useRef(null)
  const clientRef = useRef(null)
  const [status, setStatus] = useState('idle') // idle | connecting | ready | error
  const [errorMsg, setErrorMsg] = useState('')
  const [retryKey, setRetryKey] = useState(0)
  const [hasConnected, setHasConnected] = useState(false)

  const faceId = getFaceId(patientName, patient)

  // ── Expose api to parent ──
  useEffect(() => {
    if (!onMount) return
    onMount({
      speakText: async (text) => {
        if (!clientRef.current || status !== 'ready') {
          // Fallback: just return, parent will use Web Speech
          return
        }
        try {
          const res = await fetch(`/api/tts?text=${encodeURIComponent(text)}&voice=Joanna`)
          if (!res.ok) throw new Error('TTS fetch failed')
          const mp3Buffer = await res.arrayBuffer()
          const pcmBytes = await mp3ToPcm16(mp3Buffer)
          const CHUNK = 4096
          for (let i = 0; i < pcmBytes.length; i += CHUNK) {
            clientRef.current.sendAudioData(pcmBytes.slice(i, i + CHUNK))
          }
          
          // Wait for the audio to finish playing before resolving
          // 16kHz, 16-bit mono = 32000 bytes per second
          const durationMs = (pcmBytes.length / 32000) * 1000
          await new Promise(resolve => setTimeout(resolve, durationMs + 200)) // Add 200ms padding
        } catch (e) {
          console.error('Simli speakText error:', e)
          throw e // Let parent fall back to Web Speech
        }
      },
      stop: () => { try { clientRef.current?.stop() } catch (_) {} }
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  // ── Initialize Simli ──
  useEffect(() => {
    if (!videoRef.current || !audioRef.current) return

    let client = null
    let stopped = false

    async function init() {
      setStatus('connecting')
      try {
        // 1. Fetch short-lived session token & ICE servers from private server route
        const tokenRes = await fetch('/api/simli-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            faceId,
            fallbackFaceIds: getFallbackFaceIds(patientName, faceId, patient),
          }),
        })
        const tokenData = await tokenRes.json().catch(() => ({}))
        if (!tokenRes.ok || !tokenData?.session_token) {
          if (stopped) return
          setStatus('error')
          setErrorMsg(tokenData?.error || 'Failed to connect avatar')
          return
        }
        if (stopped) return

        // 2. Dynamic import client in browser only to avoid SSR issues
        const { SimliClient } = await import('simli-client')
        if (stopped) return

        // 3. Create client — pass actual DOM elements (not refs)
        client = new SimliClient(
          tokenData.session_token,
          videoRef.current,
          audioRef.current,
          tokenData.iceServers || null
        )
        clientRef.current = client

        // 4. Register events (Simli v3 event names)
        client.on('start', () => {
          if (stopped) return
          setStatus('ready')
          setHasConnected(true)
          onReady?.()
        })
        client.on('stop', () => {
          if (stopped) return
          setStatus('idle')
        })
        client.on('startup_error', (reason) => {
          if (stopped) return
          console.error('Simli startup_error:', reason)
          setStatus('error')
          setErrorMsg('Avatar startup failed')
          onError?.('Avatar startup failed')
        })
        client.on('error', (reason) => {
          if (stopped) return
          console.error('Simli error:', reason)
          setStatus('error')
          setErrorMsg('Avatar connection error')
          onError?.('Avatar connection error')
        })

        // 5. Start — also set ready here as fallback since 'start' event
        //    may fire before we register the listener
        await client.start()
        if (!stopped && status !== 'ready') {
          setStatus('ready')
          onReady?.()
        }

        // Extra fallback: watch for the video element to start playing
        if (videoRef.current) {
          videoRef.current.addEventListener('playing', () => {
            if (!stopped) { setStatus('ready'); onReady?.() }
          }, { once: true })
        }
      } catch (err) {
        if (stopped) return
        console.error('Failed to initialize SimliClient:', err)
        setStatus('error')
        setErrorMsg('Failed to connect avatar')
      }
    }

    init()

    return () => {
      stopped = true
      try { client?.stop() } catch (_) {}
      clientRef.current = null
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faceId, retryKey])

  return (
    <div className="flex flex-col items-center justify-center p-6">
      <div className="relative">
        {/* Speaking aura */}
        {isSpeaking && status === 'ready' && (
          <>
            <div className="absolute inset-0 rounded-2xl bg-teal/30 animate-ping" style={{ animationDuration: '1.4s' }} />
            <div className="absolute -inset-2 rounded-2xl bg-teal/15 animate-pulse" style={{ animationDuration: '2s' }} />
          </>
        )}

        {/* Video call frame */}
        <div
          className={`relative z-10 rounded-2xl overflow-hidden border-4 shadow-2xl transition-all duration-500 ${
            isSpeaking && status === 'ready'
              ? 'border-teal shadow-teal/40'
              : 'border-slate-200/60 shadow-slate-300'
          }`}
          style={{ width: 280, height: 280 }}
        >
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover bg-slate-900"
          />
          <audio ref={audioRef} autoPlay playsInline className="hidden" />

          {/* Connecting overlay */}
          {status === 'connecting' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/40 backdrop-blur-sm z-20">
              <div className="w-10 h-10 border-4 border-white/20 border-t-white rounded-full animate-spin mb-3"></div>
              <p className="text-white font-medium drop-shadow-md tracking-wide">Connecting...</p>
            </div>
          )}

          {status === 'idle' && hasConnected && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/70 backdrop-blur-sm z-20">
              <p className="text-white mb-3 font-medium">Avatar Paused</p>
              <button 
                onClick={() => {
                  setStatus('connecting')
                  setRetryKey(k => k + 1)
                }}
                className="bg-teal text-white px-4 py-2 rounded-lg font-medium shadow-lg hover:bg-teal-600 transition-colors"
              >
                Reconnect
              </button>
            </div>
          )}

          {status === 'idle' && !hasConnected && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/40 backdrop-blur-sm z-20">
              <p className="text-white/80 font-medium">Initializing...</p>
            </div>
          )}

          {/* Error overlay — shows static photo fallback */}
          {status === 'error' && (
            <div className="absolute inset-0 bg-slate-800 flex flex-col items-center justify-center gap-2 p-4">
              <div className="w-20 h-20 rounded-full bg-slate-600 flex items-center justify-center text-4xl">
                👩‍⚕️
              </div>
              <p className="text-white/70 text-xs text-center">{errorMsg}</p>
            </div>
          )}

          {/* Live badge */}
          {status === 'ready' && (
            <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-black/50 rounded-full px-2 py-0.5">
              <div className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-teal animate-pulse' : 'bg-green-400'}`} />
              <span className="text-white text-[10px] font-semibold">{isSpeaking ? 'Speaking' : 'Live'}</span>
            </div>
          )}
        </div>

        {/* Speaking dot */}
        {isSpeaking && status === 'ready' && (
          <span className="absolute -bottom-1 -right-1 z-20 w-5 h-5 rounded-full bg-teal border-2 border-white animate-pulse" />
        )}
      </div>

      <h3 className="mt-5 font-head text-xl text-navy font-semibold">{patientName}</h3>
      <p className={`mt-1 text-sm font-medium transition-colors duration-300 ${
        status === 'connecting' ? 'text-amber-500' :
        status === 'error'     ? 'text-red-500'    :
        isSpeaking             ? 'text-teal animate-pulse' : 'text-slate-400'
      }`}>
        {status === 'connecting' ? 'Connecting…'             :
         status === 'error'      ? 'Avatar offline — voice only' :
         isSpeaking              ? '● Speaking…'             : 'Listening…'}
      </p>
    </div>
  )
}
