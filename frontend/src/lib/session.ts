import { api, refreshRatings } from './api'
import { connectSocket, reconnectSocket } from './socket'
import { showToast, useStore } from './store'

/** Called once on startup: who am I, then open the realtime connection. */
export async function boot(): Promise<void> {
  const [{ googleClientId }, { user }] = await Promise.all([api.config(), api.session()])
  useStore.setState({ googleClientId, user })
  connectSocket()
  void refreshRatings()
}

export async function signInWithGoogle(credential: string): Promise<void> {
  try {
    const { user } = await api.google(credential)
    useStore.setState({ user })
    reconnectSocket()
    void refreshRatings()
    showToast(`Signed in as ${user.name}`)
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Sign-in failed')
  }
}

/** Sign out and continue as a brand new guest. */
export async function signOut(): Promise<void> {
  await api.logout()
  const { user } = await api.session()
  useStore.setState({ user, ratings: [] })
  reconnectSocket()
}

export async function rename(name: string): Promise<boolean> {
  try {
    const { user } = await api.rename(name)
    useStore.setState({ user })
    return true
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Could not rename')
    return false
  }
}
