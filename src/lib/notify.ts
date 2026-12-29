// Talking to the browser about notifications. Kept apart from the reminder rules so those stay testable.

export interface NotifyStatus {
  supported: boolean                 // this browser can show notifications at all
  permission: NotificationPermission | 'unsupported'
  ios: boolean
  standalone: boolean                // opened from the Home Screen / installed
  needsInstall: boolean              // iPhone in Safari: must be added to the Home Screen first
  push: boolean                      // can receive pushes with the app closed (needs the server from part 2)
}

export function notifyStatus(): NotifyStatus {
  const ua = navigator.userAgent
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  const supported = 'Notification' in window && 'serviceWorker' in navigator
  return {
    supported, ios, standalone,
    permission: supported ? Notification.permission : 'unsupported',
    needsInstall: ios && !standalone,
    push: supported && 'PushManager' in window,
  }
}

export async function askPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!('Notification' in window)) return 'unsupported'
  try { return await Notification.requestPermission() } catch { return Notification.permission }
}

/** Shows a notification now, through the service worker so tapping it opens the app. */
export async function showNow(title: string, body: string, url = '/notifications', tag?: string): Promise<boolean> {
  if (!('Notification' in window) || Notification.permission !== 'granted') return false
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    const opts: NotificationOptions = { body, tag, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { url } }
    if (reg) await reg.showNotification(title, opts)
    else new Notification(title, opts)
    return true
  } catch {
    return false
  }
}
