import { useState, useEffect } from 'react'
import { api } from '../api'
import ContentCard from '../components/ContentCard'
import ContentCardSkeleton from '../components/ContentCardSkeleton'
import styles from './Browse.module.css'

export default function Movies() {
  const [movies, setMovies] = useState([])
  const [loading, setLoading] = useState(true)
  const [genre, setGenre] = useState('')
  const [sort, setSort] = useState('imdb_rating')

  useEffect(() => {
    setLoading(true)
    api.getMovies({ genre: genre || undefined, sort })
      .then((data) => setMovies(Array.isArray(data) ? data : []))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [genre, sort])

  const items = movies.map((m) => ({
    ...m,
    type: 'movie',
    year: m.year || (m.release_date ? String(m.release_date).slice(0, 4) : null),
  }))

  return (
    <div className={styles.page}>
      <div className="container">
        <h1>Movies</h1>
        <div className={styles.filters}>
          <select value={genre} onChange={(e) => setGenre(e.target.value)}>
            <option value="">All Genres</option>
            <option value="action">Action</option>
            <option value="comedy">Comedy</option>
            <option value="drama">Drama</option>
            <option value="thriller">Thriller</option>
            <option value="sci-fi">Sci-Fi</option>
            <option value="adventure">Adventure</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="imdb_rating">Top Rated</option>
            <option value="recent">Newest</option>
          </select>
        </div>
        {loading ? (
          <div className={styles.grid}>
            {Array.from({ length: 12 }).map((_, i) => (
              <ContentCardSkeleton key={i} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className={styles.empty}>No movies found.</p>
        ) : (
          <div className={styles.grid}>
            {items.map((m) => (
              <ContentCard key={m.id} item={m} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
