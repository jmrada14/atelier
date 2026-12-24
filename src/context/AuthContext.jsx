import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'

const AuthContext = createContext(null)

const SESSION_TOKEN_KEY = 'atelier_session_token'

function cleanConvexError(message, fallback) {
  let msg = message || fallback
  if (msg.includes('Uncaught Error:')) {
    msg = msg.split('Uncaught Error:').pop().split('\n')[0].trim()
  }
  return msg
}

export function AuthProvider({ children }) {
  const [sessionToken, setSessionToken] = useState(() => {
    try {
      return localStorage.getItem(SESSION_TOKEN_KEY)
    } catch {
      return null
    }
  })
  const [isLoading, setIsLoading] = useState(true)

  const signupMutation = useMutation(api.auth.signup)
  const loginMutation = useMutation(api.auth.login)
  const logoutMutation = useMutation(api.auth.logout)
  const updateProfileMutation = useMutation(api.auth.updateProfile)
  const changePasswordMutation = useMutation(api.auth.changePassword)

  const validatedUser = useQuery(
    api.auth.validateSession,
    sessionToken ? { sessionToken } : 'skip'
  )

  const user = validatedUser ?? null
  const isAuthenticated = !!user

  useEffect(() => {
    if (sessionToken === null) {
      setIsLoading(false)
    } else if (validatedUser !== undefined) {
      setIsLoading(false)
    } else {
      setIsLoading(true)
    }
  }, [sessionToken, validatedUser])

  useEffect(() => {
    if (sessionToken && validatedUser === null && !isLoading) {
      localStorage.removeItem(SESSION_TOKEN_KEY)
      setSessionToken(null)
    }
  }, [sessionToken, validatedUser, isLoading])

  const signup = useCallback(async ({ email, password, name }) => {
    try {
      const result = await signupMutation({ email, password, name })
      localStorage.setItem(SESSION_TOKEN_KEY, result.sessionToken)
      setSessionToken(result.sessionToken)
      return { success: true, user: result.user }
    } catch (error) {
      let errorMessage = cleanConvexError(error.message, 'Account creation failed')
      const lower = errorMessage.toLowerCase()
      if (lower.includes('email already registered')) {
        errorMessage = 'This email is already registered. Sign in instead.'
      } else if (lower.includes('invalid email')) {
        errorMessage = 'Enter a valid email address.'
      } else if (lower.includes('password must be')) {
        errorMessage = 'Password must be at least 8 characters long.'
      } else if (lower.includes('network')) {
        errorMessage = 'Network error. Check your connection and try again.'
      }
      return { success: false, error: errorMessage }
    }
  }, [signupMutation])

  const login = useCallback(async ({ email, password }) => {
    try {
      const result = await loginMutation({ email, password })
      if (!result?.sessionToken) {
        return { success: false, error: 'Sign in failed. No session was returned.' }
      }
      localStorage.setItem(SESSION_TOKEN_KEY, result.sessionToken)
      setSessionToken(result.sessionToken)
      return { success: true, user: result.user }
    } catch (error) {
      let errorMessage = cleanConvexError(error.message, 'Sign in failed')
      const lower = errorMessage.toLowerCase()
      if (lower.includes('invalid email or password')) {
        errorMessage = 'Invalid email or password. Check your details and try again.'
      } else if (lower.includes('network')) {
        errorMessage = 'Network error. Check your connection and try again.'
      }
      return { success: false, error: errorMessage }
    }
  }, [loginMutation])

  const logout = useCallback(async () => {
    try {
      if (sessionToken) {
        await logoutMutation({ sessionToken })
      }
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      localStorage.removeItem(SESSION_TOKEN_KEY)
      setSessionToken(null)
    }
  }, [sessionToken, logoutMutation])

  const updateProfile = useCallback(async (updates) => {
    if (!sessionToken) {
      return { success: false, error: 'Not authenticated' }
    }
    try {
      const result = await updateProfileMutation({
        sessionToken,
        ...updates,
      })
      return { success: true, user: result }
    } catch (error) {
      return { success: false, error: cleanConvexError(error.message, 'Could not update profile') }
    }
  }, [sessionToken, updateProfileMutation])

  const changePassword = useCallback(async ({ currentPassword, newPassword }) => {
    if (!sessionToken) {
      return { success: false, error: 'Not authenticated' }
    }
    try {
      await changePasswordMutation({
        sessionToken,
        currentPassword,
        newPassword,
      })
      return { success: true }
    } catch (error) {
      return { success: false, error: cleanConvexError(error.message, 'Could not update password') }
    }
  }, [sessionToken, changePasswordMutation])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        sessionToken,
        signup,
        login,
        logout,
        updateProfile,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export default AuthContext
