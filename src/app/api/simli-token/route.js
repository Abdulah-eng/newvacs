import { NextResponse } from 'next/server'
import { createClient } from '../../../lib/supabase/server'

const SIMLI_API_URL = 'https://api.simli.ai'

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

    const tokenRes = await fetch(`${SIMLI_API_URL}/compose/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-simli-api-key': apiKey,
      },
      body: JSON.stringify({
        faceId,
        handleSilence: true,
        maxSessionLength: 3600,
        maxIdleTime: 600,
        model: 'fasttalk',
      }),
      cache: 'no-store',
    })

    if (!tokenRes.ok) {
      const errorText = await tokenRes.text()
      console.error('Simli token error:', tokenRes.status, errorText)
      return NextResponse.json(
        { error: 'Failed to generate Simli session token' },
        { status: tokenRes.status >= 400 && tokenRes.status < 500 ? tokenRes.status : 502 }
      )
    }

    const tokenData = await tokenRes.json()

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
