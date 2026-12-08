import { createContext, useContext, useEffect, useState } from 'react'

export const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

/** Runs an async loader and reports loading, data and error, ignoring stale results. */
export function useAsync(loader, deps) {
  const [state, setState] = useState({ loading: true, data: undefined, error: null })
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    let live = true
    setState((s) => ({ ...s, loading: true, error: null }))
    loader().then(
      (data) => live && setState({ loading: false, data, error: null }),
      (error) => live && setState({ loading: false, data: undefined, error }),
    )
    return () => {
      live = false
    }
  }, [...deps, turn]) // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, reload: () => setTurn((t) => t + 1) }
}

export function friendlyError(error) {
  const messages = {
    'auth/invalid-credential': 'That email and password do not match.',
    'auth/email-already-in-use': 'That email already has an account. Sign in instead.',
    'auth/weak-password': 'Use a password of at least 8 characters.',
    'auth/invalid-email': 'Check the email address.',
    'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
    'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups and try again.',
    'auth/popup-closed-by-user': 'The Google window was closed before sign-in finished.',
    'auth/unauthorized-domain': 'This web address is not yet allowed in Firebase.',
    'auth/network-request-failed': 'No connection. Check your internet and try again.',
    'permission-denied': 'You do not have permission to do that.',
    'resource-exhausted': 'The free daily limit has been reached. Please try again tomorrow.',
    unavailable: 'No connection. Check your internet and try again.',
  }
  return messages[error?.code] ?? error?.message ?? 'Something went wrong. Please try again.'
}
