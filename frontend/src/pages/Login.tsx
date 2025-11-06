import React, { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from 'react-i18next'
import { Role } from '@/types/User'

const Login: React.FC = () => {
  const { login } = useAuth()
  const { t } = useTranslation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('viewer')
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!username) {
      setError('Username required')
      return
    }
    // Since this is a mock login, any username/password will work
    await login(username, password, role, remember)
  }

  return (
    <div className="login-page">
      <h2>{t('app.login')}</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label>Username</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div>
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div>
          <label>Role</label>
          <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
            <option value="viewer">Viewer</option>
            <option value="Port Authority Officer">Port Authority Officer</option>
            <option value="Logistics Operator">Logistics Operator</option>
            <option value="Administrator">Administrator</option>
          </select>
        </div>
        <div>
          <label className="checkbox-label">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            <span>Remember me</span>
          </label>
        </div>
        {error && <div style={{ color: 'red' }}>{error}</div>}
        <button type="submit">{t('app.login')}</button>
      </form>
      <p style={{ marginTop: 12 }}>
        Tip: isto é um login mock. Usar qualquer username/password para avançar no desenvolvimento.
      </p>
    </div>
  )
}

export default Login
