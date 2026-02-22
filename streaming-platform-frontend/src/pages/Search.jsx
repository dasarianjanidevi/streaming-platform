import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../api'
import ContentRow from '../components/ContentRow'
import LoadingSpinner from '../components/LoadingSpinner'
import styles from './Search.module.css'

export default function Search() {
  const [searchParams] = useSearchParams()
  const q = searchParams.get('q') || ''
  const [results, setResults] = useState({ movies: [], shows: [], sports: [], channels: [] })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!q.trim()) {
      setResults({ movies: [], shows: [], sports: [], channels: [] })
      setError('')
      return
    }
    setLoading(true)
    setError('')
    api.search(q)
      .then(setResults)
      .catch((err) => {
        setError(err.message)
        setResults({ movies: [], shows: [], sports: [], channels: [] })
      })
      .finally(() => setLoading(false))
  }, [q])

  const movies = (results.movies || []).map((m) => ({
    ...m,
    type: 'movie',
    year: m.release_date ? String(m.release_date).slice(0, 4) : null,
  }))
  const shows = (results.shows || []).map((s) => ({
    ...s,
    type: 'series',
    year: s.release_date ? String(s.release_date).slice(0, 4) : null,
  }))
  const sports = (results.sports || []).map((s) => ({
    id: s.id,
    title: s.match_title || s.match || 'Match',
    type: 'live_sports',
    sport: s.sport,
    status: s.status,
    tournament: s.tournament,
    thumbnail: s.thumbnail,
  }))
  const hasResults = movies.length || shows.length || sports.length

  if (!q.trim()) {
    return (
      <div className={styles.page}>
        <div className="container">
          <h1>Search</h1>
          <p className={styles.hint}>Enter a search term to find movies, shows, and sports.</p>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className="container">
        <h1>Results for "{q}"</h1>
        {loading ? (
          <div className={styles.loading}>
            <LoadingSpinner size="medium" />
            <p>Searching...</p>
          </div>
        ) : error ? (
          <p className={styles.error}>{error}</p>
        ) : !hasResults ? (
          <div className={styles.empty}>
            <p>No results found for "{q}".</p>
            <p className={styles.hint}>Try different keywords or check spelling.</p>
          </div>
        ) : (
          <>
            {movies.length > 0 && (
              <ContentRow title="Movies" items={movies} />
            )}
            {shows.length > 0 && (
              <ContentRow title="TV Shows" items={shows} />
            )}
            {sports.length > 0 && (
              <ContentRow title="Sports" items={sports} type="sports" />
            )}
          </>
        )}
      </div>
    </div>
  )
}
