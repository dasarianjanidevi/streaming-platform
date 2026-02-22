import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import ContentRow from '../components/ContentRow'
import LoadingSpinner from '../components/LoadingSpinner'
import styles from './Home.module.css'

const PLACEHOLDER = 'https://via.placeholder.com/1920x1080/161f2e/6b7b90?text=Featured'

export default function Home() {
  const [sections, setSections] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.getHome()
      .then(setSections)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const heroItem = sections
    .find((s) => s.id === 'trending_now')?.content?.[0] ||
    sections.find((s) => s.id === 'continue_watching')?.content?.[0] ||
    sections[0]?.content?.[0]
  const heroType = heroItem?.type === 'series' ? 'shows' : heroItem?.type === 'movie' ? 'movies' : null
  const heroHref = heroType ? `/${heroType}/${heroItem?.id}` : null

  if (loading) {
    return (
      <div className={styles.center}>
        <LoadingSpinner size="large" />
        <p className={styles.loadingText}>Loading...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.center}>
        <p className={styles.error}>Error: {error}</p>
      </div>
    )
  }

  return (
    <div className={styles.home}>
      {heroItem && heroHref && (
        <div
          className={styles.hero}
          style={{
            backgroundImage: `linear-gradient(to top, var(--bg-primary) 0%, transparent 50%, rgba(0,0,0,0.3) 100%), url(${heroItem.thumbnail || heroItem.poster || PLACEHOLDER})`,
          }}
        >
          <div className="container">
            <div className={styles.heroContent}>
              <span className={styles.heroBadge}>
                {heroItem.type === 'movie' ? 'Movie' : heroItem.type === 'series' ? 'TV Show' : heroItem.sport || 'Trending'}
              </span>
              <h1>{heroItem.title}</h1>
              {(heroItem.imdbRating ?? heroItem.imdb_rating) != null && (
                <p className={styles.heroRating}>★ {Number(heroItem.imdbRating ?? heroItem.imdb_rating).toFixed(1)}</p>
              )}
              <Link to={heroHref} className={styles.heroBtn}>Watch Now</Link>
            </div>
          </div>
        </div>
      )}
      <div className="container">
        {sections.map((sec) => (
          <ContentRow
            key={sec.id}
            title={sec.title}
            items={sec.content}
            type={sec.id === 'live_sports' ? 'sports' : 'content'}
            showProgress={sec.id === 'continue_watching'}
          />
        ))}
      </div>
    </div>
  )
}
