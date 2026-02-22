import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import LoadingSpinner from '../components/LoadingSpinner'
import styles from './ContentDetail.module.css'

const PLACEHOLDER = 'https://via.placeholder.com/1280x720/161f2e/6b7b90?text=No+Image'

export default function ContentDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isLoggedIn } = useAuth()
  const [content, setContent] = useState(null)
  const [seasons, setSeasons] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)

  const showToast = (msg, success = true) => {
    setToast({ msg, success })
    setTimeout(() => setToast(null), 2500)
  }

  useEffect(() => {
    if (!id) return
    setLoading(true)
    setError('')
    api.getContent(id)
      .then((c) => {
        setContent(c)
        if (c?.type === 'series') {
          return api.getSeasons(id).then(setSeasons)
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [id])

  const handleAddWatchlist = async () => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    try {
      await api.addToWatchlist(parseInt(id, 10), content.type)
      showToast('Added to watchlist')
    } catch (err) {
      showToast(err.message || 'Failed to add', false)
    }
  }

  if (loading || (!content && !error)) {
    return (
      <div className={styles.center}>
        <LoadingSpinner size="large" />
        <p className={styles.loadingText}>Loading...</p>
      </div>
    )
  }

  if (error || !content) {
    return (
      <div className={styles.center}>
        <p className={styles.error}>{error || 'Content not found'}</p>
        <button className={styles.backBtn} onClick={() => navigate(-1)}>Go back</button>
      </div>
    )
  }

  const imdbRating = content.imdbRating ?? content.imdb_rating
  const year = content.release_date ? String(content.release_date).slice(0, 4) : null

  return (
    <div className={styles.page}>
      {toast && (
        <div className={`${styles.toast} ${toast.success ? styles.toastSuccess : styles.toastError}`}>
          {toast.msg}
        </div>
      )}
      <div
        className={styles.hero}
        style={{
          backgroundImage: `linear-gradient(to top, var(--bg-primary) 0%, transparent 40%, rgba(0,0,0,0.4) 100%), url(${content.poster || content.thumbnail || PLACEHOLDER})`,
        }}
      >
        <div className="container">
          <div className={styles.heroContent}>
            <span className={styles.badge}>{content.type === 'movie' ? 'Movie' : 'TV Show'}</span>
            <h1>{content.title}</h1>
            <div className={styles.meta}>
              {imdbRating != null && <span>★ {Number(imdbRating).toFixed(1)}</span>}
              {year && <span>{year}</span>}
              {content.duration && <span>{content.duration} min</span>}
              {content.rating && <span>{content.rating}</span>}
            </div>
            <p className={styles.desc}>{content.description || 'No description available.'}</p>
            <div className={styles.actions}>
              <button className={styles.playBtn}>Play</button>
              {isLoggedIn && (
                <button className={styles.watchlistBtn} onClick={handleAddWatchlist}>
                  + Watchlist
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="container">
        {content.genres?.length > 0 && (
          <p className={styles.genres}>{content.genres.join(' • ')}</p>
        )}
        {content.languages && (content.languages.audio?.length || content.languages.subtitles?.length) && (
          <section>
            <h2>Languages</h2>
            <p className={styles.langText}>
              {[
                content.languages.audio?.length && `Audio: ${content.languages.audio.join(', ')}`,
                content.languages.subtitles?.length && `Subtitles: ${content.languages.subtitles.join(', ')}`,
              ].filter(Boolean).join(' • ')}
            </p>
          </section>
        )}
        {content.cast?.length > 0 && (
          <section>
            <h2>Cast</h2>
            <div className={styles.cast}>
              {content.cast.map((c, i) => (
                <div key={i} className={styles.castItem}>
                  <strong>{c.name}</strong>
                  <span>{c.role}</span>
                </div>
              ))}
            </div>
          </section>
        )}
        {content.type === 'series' && seasons.length > 0 && (
          <section>
            <h2>Seasons</h2>
            <div className={styles.seasons}>
              {seasons.map((s) => (
                <div key={s.id} className={styles.seasonCard}>
                  <h3>Season {s.seasonNumber}</h3>
                  <p>{s.episodes} episodes</p>
                  {s.description && <span className={styles.seasonDesc}>{s.description}</span>}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
