import { NextResponse } from 'next/server'
import { createClient } from '../../../lib/supabase/server'

const SIMLI_API_URL = 'https://api.simli.ai'
const VERIFIED_FALLBACK_FACES = [
  'cace3ef7-a4c4-425d-a8cf-a5358eb0c427', // Verified active default face
  '14c60d62-6ebf-424d-b626-1f4f91c33b04', // Anna (Trinity-2 default)
]

async function requestSimliToken(apiKey, faceId, model = 'fasttalk') {
  const payload = {
    faceId,
    handleSilence: true,
    maxSessionLength: 3600,
    maxIdleTime: 600,
  }
  if (model) payload.model = model

  return fetch(`${SIMLI_API_URL}/compose/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-simli-api-key': apiKey,
    },
    body: JSON.stringify(payload),
    cache: 'no-store',
  })
}

export async function POST(request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const apiKey = process.env.SIMLI_API_KEY || process.env.NEXT_PUBLIC_SIMLI_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'Simli API key not set' }, { status: 500 })
  }

  try {
    const body = await request.json()
    const faceId = typeof body?.faceId === 'string' ? body.faceId.trim() : ''
    if (!faceId) {
      return NextResponse.json({ error: 'faceId is required' }, { status: 400 })
    }

    const extraFallbacks = Array.isArray(body?.fallbackFaceIds)
      ? body.fallbackFaceIds.filter(f => typeof f === 'string' && f.trim()).map(f => f.trim())
      : []

    const candidateFaces = [...new Set([faceId, ...extraFallbacks, ...VERIFIED_FALLBACK_FACES])]

    let tokenData = null
    let lastStatus = 502
    let lastErrorText = ''

    for (const candidateFaceId of candidateFaces) {
      for (const model of ['fasttalk', null]) {
        const tokenRes = await requestSimliToken(apiKey, candidateFaceId, model)
        if (tokenRes.ok) {
          tokenData = await tokenRes.json()
          break
        }
        lastStatus = tokenRes.status
        lastErrorText = await tokenRes.text()
        console.warn(`Simli token attempt failed (face=${candidateFaceId}, model=${model || 'default'}):`, lastStatus, lastErrorText)

        // Fail immediately on auth/billing errors rather than retrying fallbacks
        if (lastStatus === 401 || lastStatus === 402 || lastStatus === 403 || lastStatus === 429) {
          break
        }
        if (lastStatus === 400 || lastStatus === 404 || lastStatus === 410 || lastStatus === 422) {
          continue
        }
        break
      }
      if (tokenData || lastStatus === 401 || lastStatus === 402 || lastStatus === 403 || lastStatus === 429) {
        break
      }
    }

    if (!tokenData?.session_token) {
      return NextResponse.json(
        { error: 'Failed to generate Simli session token' },
        { status: lastStatus >= 400 && lastStatus < 500 ? lastStatus : 502 }
      )
    }

    let iceServers = [{ urls: ['stun:stun.l.google.com:19302'] }]
    try {
      const iceRes = await fetch(`${SIMLI_API_URL}/compose/ice`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'x-simli-api-key': apiKey,
        },
        cache: 'no-store',
      })
      if (iceRes.ok) {
        const servers = await iceRes.json()
        if (Array.isArray(servers) && servers.length > 0) {
          iceServers = servers
        }
      }
    } catch (_) {
      // Fall back to default STUN server if ICE lookup fails
    }

    return NextResponse.json({
      session_token: tokenData.session_token,
      iceServers,
    })
  } catch (error) {
    console.error('Simli token route error:', error?.message || error)
    return NextResponse.json(
      { error: 'Failed to initialize Simli session' },
      { status: 500 }
    )
  }
}
