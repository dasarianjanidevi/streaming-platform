import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import ContentCard from '../components/ContentCard'
import ContentCardSkeleton from '../components/ContentCardSkeleton'
import LoadingSpinner from '../components/LoadingSpinner'
import styles from './Watchlist.module.css'

export default function Watchlist() {
  const { isLoggedIn } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    api.getWatchlist()
      .then((data) => setItems(Array.isArray(data) ? data : []))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [isLoggedIn, navigate])

  const handleRemove = async (contentId) => {
    try {
      await api.removeFromWatchlist(contentId)
      setItems((prev) => prev.filter((i) => i.id !== contentId))
    } catch (err) {
      alert(err.message)
    }
  }

  if (!isLoggedIn) return null

  if (loading) {
    return (
      <div className={styles.page}>
        <div className="container">
          <h1>My Watchlist</h1>
          <div className={styles.grid}>
            {Array.from({ length: 6 }).map((_, i) => (
              <ContentCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    )
  }

  const cardItems = items.map((item) => ({
    ...item,
    type: item.contentType === 'series' ? 'series' : item.contentType === 'sports' ? 'live_sports' : 'movie',
  }))

  return (
    <div className={styles.page}>
      <div className="container">
        <h1>My Watchlist</h1>
        {items.length === 0 ? (
          <div className={styles.empty}>
            <p>Your watchlist is empty.</p>
            <p className={styles.hint}>Add movies and shows from their detail pages to watch later.</p>
          </div>
        ) : (
          <div className={styles.grid}>
            {cardItems.map((item) => (
              <div key={item.id} className={styles.cardWrap}>
                <ContentCard item={item} />
                <button
                  className={styles.removeBtn}
                  onClick={() => handleRemove(item.id)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
