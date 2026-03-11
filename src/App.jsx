import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/700.css'

function App() {
  console.log('Giphy key:', import.meta.env.VITE_GIPHY_API_KEY)
  const API_KEY = import.meta.env.VITE_WEATHER_API_KEY
  const GIPHY_KEY = import.meta.env.VITE_GIPHY_API_KEY

  const [city, setCity] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [data, setData] = useState(null)
  const [tempGif, setTempGif] = useState('')
  const [windGif, setWindGif] = useState('')
  const [humidityGif, setHumidityGif] = useState('')

  const abortRef = useRef(null)

  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort()
    }
  }, [])

  const styles = useMemo(() => {
    return {
      page: {
        minHeight: '100vh',
        background: '#0f0f0f',
        color: '#fff',
        display: 'flex',
        justifyContent: 'center',
        paddingTop: 64,
        paddingLeft: 18,
        paddingRight: 18,
        fontFamily:
          '"DM Sans", ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial, "Noto Sans", "Apple Color Emoji", "Segoe UI Emoji"',
      },
      container: {
        width: '100%',
        maxWidth: 480,
      },
      header: {
        marginBottom: 18,
      },
      title: {
        fontSize: 40,
        lineHeight: 1.1,
        margin: 0,
        letterSpacing: '-0.02em',
        fontWeight: 700,
      },
      tagline: {
        marginTop: 8,
        marginBottom: 0,
        color: 'rgba(255,255,255,0.72)',
        fontSize: 14,
      },
      searchRow: {
        display: 'flex',
        gap: 10,
        alignItems: 'center',
        marginTop: 18,
        marginBottom: 18,
      },
      input: {
        flex: 1,
        background: '#1a1a1a',
        border: '1px solid #222',
        borderRadius: 10,
        padding: '10px 14px',
        color: '#fff',
        outline: 'none',
        fontSize: 14,
      },
      button: {
        background: '#fff',
        color: '#0f0f0f',
        border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: 9999,
        padding: '10px 14px',
        fontWeight: 700,
        cursor: 'pointer',
        whiteSpace: 'nowrap',
      },
      buttonDisabled: {
        opacity: 0.6,
        cursor: 'not-allowed',
      },
      helperRow: {
        minHeight: 22,
        marginBottom: 14,
      },
      helperText: {
        margin: 0,
        fontSize: 13,
        color: 'rgba(255,255,255,0.75)',
      },
      errorText: {
        margin: 0,
        fontSize: 13,
        color: '#ff6b6b',
      },
      card: {
        background: '#111',
        border: '1px solid #222',
        borderRadius: 20,
        padding: 28,
      },
      cityLine: {
        margin: 0,
        fontSize: 16,
        color: 'rgba(255,255,255,0.85)',
        fontWeight: 700,
        letterSpacing: '0.01em',
      },
      temp: {
        marginTop: 10,
        marginBottom: 8,
        fontSize: 64,
        fontWeight: 700,
        letterSpacing: '-0.03em',
      },
      desc: {
        margin: 0,
        fontSize: 14,
        color: 'rgba(255,255,255,0.8)',
      },
      statsGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 12,
        marginTop: 18,
      },
      statBox: {
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: 14,
        padding: 14,
      },
      statLabel: {
        margin: 0,
        fontSize: 12,
        color: 'rgba(255,255,255,0.65)',
      },
      statValue: {
        marginTop: 6,
        marginBottom: 0,
        fontSize: 16,
        fontWeight: 700,
      },
    }
  }, [])

  function capWords(s) {
    return String(s || '')
      .split(' ')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ')
  }

  function getWeatherPrompt(type, value) {
    const v = Number(value)

    if (type === 'temp') {
      if (v < 0) return 'blizzard snowstorm freezing'
      if (v >= 0 && v < 10) return 'cold winter cloudy day'
      if (v >= 10 && v < 20) return 'mild spring breeze'
      if (v >= 20 && v <= 30) return 'warm sunny day'
      return 'scorching hot desert sun'
    }

    if (type === 'wind') {
      if (v >= 0 && v < 5) return 'calm peaceful nature'
      if (v >= 5 && v < 20) return 'gentle breeze leaves'
      if (v >= 20 && v < 40) return 'strong wind blowing'
      if (v >= 40 && v <= 60) return 'very strong wind storm'
      return 'extreme hurricane wind'
    }

    if (type === 'humidity') {
      if (v >= 0 && v < 20) return 'dry desert cracked earth'
      if (v >= 20 && v < 40) return 'dry sunny landscape'
      if (v >= 40 && v < 60) return 'fresh comfortable weather'
      if (v >= 60 && v <= 80) return 'humid tropical air'
      return 'foggy misty humid'
    }

    return ''
  }

  async function fetchGif(prompt) {
    const key = String(import.meta.env.VITE_GIPHY_API_KEY || '').trim()
    if (!key) return ''

    const url = `https://api.giphy.com/v1/gifs/search?api_key=${key}&q=${encodeURIComponent(
      prompt
    )}&limit=10&rating=g`
    const res = await fetch(url)
    const json = await res.json().catch(() => null)
    console.log('giphy response:', json)
    const items = Array.isArray(json?.data) ? json.data : []
    if (!items.length) return ''
    const pick = items[Math.floor(Math.random() * items.length)]
    return pick?.images?.original?.url || ''
  }

  async function fetchWeather(e) {
    e?.preventDefault?.()

    const q = city.trim()
    if (!q) return

    setLoading(true)
    setError('')
    setData(null)

    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller

    try {
      const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=e4e3598b44b7ee1f4085ca547ae5ebf2&units=metric`
      const res = await fetch(url, { signal: controller.signal })
      const json = await res.json().catch(() => null)

      if (!res.ok) {
        const message =
          json?.cod === '404' || json?.cod === 404
            ? 'City not found. Please check the spelling and try again.'
            : json?.message
              ? `Something went wrong: ${json.message}`
              : 'Something went wrong while fetching weather.'
        setError(message)
        return
      }

      setData(json)
    } catch (err) {
      if (err?.name === 'AbortError') return
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const viewModel = useMemo(() => {
    if (!data) return null
    const temp = Math.round(data?.main?.temp)
    const feels = Math.round(data?.main?.feels_like)
    const humidity = data?.main?.humidity
    const windKmh =
      typeof data?.wind?.speed === 'number'
        ? Math.round(data.wind.speed * 3.6)
        : null
    const desc = capWords(data?.weather?.[0]?.description || '')
    const cityName = data?.name || ''
    const country = data?.sys?.country || ''

    return {
      cityName,
      country,
      temp,
      feels,
      humidity,
      windKmh,
      desc,
    }
  }, [data])

  useEffect(() => {
    let cancelled = false

    async function run() {
      if (!viewModel) return

      setTempGif('')
      setWindGif('')
      setHumidityGif('')

      const tempPrompt = getWeatherPrompt('temp', viewModel.temp)
      const windPrompt = getWeatherPrompt('wind', viewModel.windKmh ?? 0)
      const humidityPrompt = getWeatherPrompt('humidity', viewModel.humidity)

      try {
        const [t, w, h] = await Promise.all([
          fetchGif(tempPrompt),
          fetchGif(windPrompt),
          fetchGif(humidityPrompt),
        ])
        if (cancelled) return
        setTempGif(t)
        setWindGif(w)
        setHumidityGif(h)
      } catch {
        // ignore GIF failures
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [viewModel])

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <h1 style={styles.title}>Weather</h1>
          <p style={styles.tagline}>know before you go</p>
        </header>

        <form onSubmit={fetchWeather} style={{ margin: 0 }}>
          <div style={styles.searchRow}>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Search city…"
              style={styles.input}
              aria-label="City"
            />
            <button
              type="submit"
              style={{
                ...styles.button,
                ...(loading ? styles.buttonDisabled : null),
              }}
              disabled={loading}
            >
              {loading ? 'Searching…' : 'Search'}
            </button>
          </div>
        </form>

        <div style={styles.helperRow}>
          {loading ? (
            <p style={styles.helperText}>Loading weather…</p>
          ) : error ? (
            <p style={styles.errorText}>{error}</p>
          ) : (
            <p style={styles.helperText}>
              Type a city name and hit Search.
            </p>
          )}
        </div>

        <AnimatePresence mode="wait">
          {viewModel ? (
            <motion.div
              key={`${viewModel.cityName}-${viewModel.country}-${viewModel.temp}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              style={styles.card}
            >
              <p style={styles.cityLine}>
                {viewModel.cityName}
                {viewModel.country ? `, ${viewModel.country}` : ''}
              </p>

              <div style={styles.temp}>{viewModel.temp}°C</div>
              <p style={styles.desc}>{viewModel.desc}</p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr',
                  gap: 12,
                  marginTop: 18,
                }}
              >
                {[
                  {
                    label: 'Temperature',
                    value: `${viewModel.temp}°C`,
                    gif: tempGif,
                  },
                  {
                    label: 'Wind',
                    value: `${viewModel.windKmh ?? '—'} km/h`,
                    gif: windGif,
                  },
                  {
                    label: 'Humidity',
                    value: `${viewModel.humidity}%`,
                    gif: humidityGif,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    style={{
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.06)',
                      borderRadius: 14,
                      padding: 12,
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ width: '100%', marginBottom: 10 }}>
                      {item.gif ? (
                        <img
                          src={item.gif}
                          alt={item.label}
                          style={{
                            width: '100%',
                            height: 140,
                            objectFit: 'cover',
                            borderRadius: 12,
                            display: 'block',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: 140,
                            objectFit: 'cover',
                            borderRadius: 12,
                            background: 'rgba(255,255,255,0.06)',
                          }}
                        />
                      )}
                    </div>
                    <p style={{ ...styles.statLabel, margin: 0 }}>
                      {item.label}
                    </p>
                    <p style={{ ...styles.statValue, marginBottom: 0 }}>
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              <div style={styles.statsGrid}>
                <div style={styles.statBox}>
                  <p style={styles.statLabel}>Feels like</p>
                  <p style={styles.statValue}>{viewModel.feels}°C</p>
                </div>
                <div style={styles.statBox}>
                  <p style={styles.statLabel}>Humidity</p>
                  <p style={styles.statValue}>{viewModel.humidity}%</p>
                </div>
                <div style={styles.statBox}>
                  <p style={styles.statLabel}>Wind</p>
                  <p style={styles.statValue}>
                    {viewModel.windKmh ?? '—'} km/h
                  </p>
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  )
}

export default App
