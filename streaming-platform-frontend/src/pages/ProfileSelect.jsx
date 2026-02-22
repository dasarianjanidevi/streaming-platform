import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../api'
import styles from './ProfileSelect.module.css'

const AVATARS = ['avatar_1', 'avatar_2', 'avatar_3', 'avatar_4', 'avatar_5']

export default function ProfileSelect() {
  const { profiles, selectProfile } = useAuth()
  const navigate = useNavigate()

  const handleSelect = async (profileId) => {
    try {
      await api.selectProfile(profileId)
      selectProfile(profileId)
      navigate('/')
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className={styles.wrap}>
      <h1>Who's watching?</h1>
      <div className={styles.grid}>
        {profiles.map((p) => (
          <button
            key={p.id}
            className={styles.profile}
            onClick={() => handleSelect(p.id)}
          >
            <div className={styles.avatar}>
              {p.avatar ? (
                <span>{String(p.name).charAt(0)}</span>
              ) : (
                <span>{String(p.name).charAt(0)}</span>
              )}
            </div>
            <span className={styles.name}>{p.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
