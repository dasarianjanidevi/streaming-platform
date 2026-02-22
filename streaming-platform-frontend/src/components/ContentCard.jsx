import { Link } from 'react-router-dom'
import styles from './ContentCard.module.css'

const PLACEHOLDER = 'https://via.placeholder.com/320x180/161f2e/6b7b90?text=No+Image'

function formatYear(date) {
  if (!date) return null
  const str = String(date)
  return str.slice(0, 4)
}

function formatDuration(mins) {
  if (!mins) return null
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h ? `${h}h ${m}m` : `${m}m`
}

export default function ContentCard({ item, type = 'content', showProgress }) {
  const isSports = type === 'sports' || item.type === 'live_sports'
  const contentType = item.type === 'series' ? 'shows' : 'movies'
  const href = isSports ? '/sports' : `/${contentType}/${item.id}`

  const rating = item.imdbRating ?? item.imdb_rating
  const year = formatYear(item.year ?? item.release_date)
  const duration = formatDuration(item.duration)

  const statusLabel =
    item.status === 'live' ? 'LIVE' :
    item.status === 'upcoming' ? 'Upcoming' :
    item.status === 'completed' ? 'FT' : null

  return (
    <Link to={href} className={styles.card}>
      <div className={styles.poster}>
        <img
          src={item.thumbnail || item.poster || PLACEHOLDER}
          alt={item.title || 'Content'}
          loading="lazy"
          onError={(e) => {
            e.target.src = PLACEHOLDER
          }}
        />
        {statusLabel && (
          <span className={`${styles.status} ${item.status === 'live' ? styles.live : ''}`}>
            {statusLabel}
          </span>
        )}
        {item.isHotstarSpecial && (
          <span className={styles.badge}>Special</span>
        )}
        {showProgress && item.progress > 0 && item.progress < 100 && (
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{ width: `${Math.min(100, Math.max(0, item.progress))}%` }}
            />
          </div>
        )}
      </div>
      <div className={styles.info}>
        <h3 className={styles.title}>{item.title || 'Untitled'}</h3>
        <div className={styles.meta}>
          {rating != null && !isNaN(rating) && (
            <span className={styles.rating}>★ {Number(rating).toFixed(1)}</span>
          )}
          {year && <span>{year}</span>}
          {duration && !isSports && <span>{duration}</span>}
          {item.sport && <span className={styles.sport}>{item.sport}</span>}
          {item.tournament && <span className={styles.tournament}>{item.tournament}</span>}
          {item.score && isSports && <span className={styles.score}>{item.score}</span>}
        </div>
      </div>
    </Link>
  )
}
