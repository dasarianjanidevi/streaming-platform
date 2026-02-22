import styles from './ContentCardSkeleton.module.css'

export default function ContentCardSkeleton() {
  return (
    <div className={styles.card}>
      <div className={styles.poster} />
      <div className={styles.info}>
        <div className={styles.title} />
        <div className={styles.meta} />
      </div>
    </div>
  )
}
