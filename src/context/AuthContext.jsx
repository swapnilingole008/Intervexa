import { createContext, useContext, useEffect, useState } from 'react'
import { api, getAuthToken, setAuthToken } from '../data/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = getAuthToken()
    if (!token) {
      setLoading(false)
      return
    }
    api
      .me()
      .then((u) => setUser(u))
      .catch(() => {
        setAuthToken(null)
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const applyAuthSession = (data) => {
    if (data?.token && data?.user) {
      setAuthToken(data.token)
      setUser(data.user)
      return data.user
    }
    return null
  }

  const signin = async (credentials) => {
    const data = await api.signin(credentials)
    return applyAuthSession(data)
  }

  const sendLoginOtp = async (email) => {
    return api.sendLoginOtp({ email })
  }

  const verifyLoginOtp = async (email, otp) => {
    const data = await api.verifyLoginOtp({ email, otp })
    return applyAuthSession(data)
  }

  const signup = async (payload) => {
    return api.signup(payload)
  }

  const verifySignupOtp = async (email, otp) => {
    const data = await api.verifySignupOtp({ email, otp })
    return applyAuthSession(data)
  }

  const signout = async () => {
    try {
      await api.signout()
    } catch {
      // ignore if token already expired
    }
    setAuthToken(null)
    setUser(null)
  }

  const refreshUser = async () => {
    const u = await api.me()
    setUser(u)
    return u
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        signin,
        sendLoginOtp,
        verifyLoginOtp,
        signup,
        verifySignupOtp,
        signout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
