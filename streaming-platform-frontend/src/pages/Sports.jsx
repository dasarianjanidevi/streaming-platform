import { useState, useEffect } from 'react'
import { api } from '../api'
import ContentCard from '../components/ContentCard'
import ContentCardSkeleton from '../components/ContentCardSkeleton'
import styles from './Browse.module.css'

export default function Sports() {
  const [sports, setSports] = useState([])
  const [loading, setLoading] = useState(true)
  const [liveOnly, setLiveOnly] = useState(false)

  useEffect(() => {
    setLoading(true)
    api.getSports({ live: liveOnly ? 'true' : undefined })
      .then((data) => setSports(Array.isArray(data) ? data : []))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [liveOnly])

  const items = sports.map((s) => ({
    id: s.id,
    title: s.match || s.match_title || 'Match',
    type: 'live_sports',
    sport: s.sport,
    status: s.status,
    tournament: s.tournament,
    score: s.current_status || null,
    thumbnail: s.thumbnail,
  }))

  return (
    <div className={styles.page}>
      <div className="container">
        <h1>Sports</h1>
        <div className={styles.filters}>
          <label className={styles.checkLabel}>
            <input
              type="checkbox"
              checked={liveOnly}
              onChange={(e) => setLiveOnly(e.target.checked)}
            />
            Live only
          </label>
        </div>
        {loading ? (
          <div className={styles.grid}>
            {Array.from({ length: 12 }).map((_, i) => (
              <ContentCardSkeleton key={i} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className={styles.empty}>No sports events found.</p>
        ) : (
          <div className={styles.grid}>
            {items.map((item) => (
              <ContentCard key={item.id} item={item} type="sports" />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
