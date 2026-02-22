import ContentCard from './ContentCard'
import ContentCardSkeleton from './ContentCardSkeleton'
import styles from './ContentRow.module.css'

export default function ContentRow({ title, items, type = 'content', showProgress, loading }) {
  if (loading) {
    return (
      <section className={styles.row}>
        <h2 className={styles.sectionTitle}>{title}</h2>
        <div className={styles.scroll}>
          {Array.from({ length: 6 }).map((_, i) => (
            <ContentCardSkeleton key={i} />
          ))}
        </div>
      </section>
    )
  }

  if (!items?.length) return null

  return (
    <section className={styles.row}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      <div className={styles.scroll}>
        {items.map((item) => (
          <ContentCard
            key={item.id}
            item={item}
            type={type}
            showProgress={showProgress}
          />
        ))}
      </div>
    </section>
  )
}
