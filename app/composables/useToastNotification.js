import { useToast } from 'vue-toastification'

/**
 * Toast 通知 composable (安全的客戶端版本)
 * 自動處理 SSR 情況
 */
export const useToastNotification = () => {
  let toast = null

  // 只在客戶端初始化 toast
  if (process.client) {
    toast = useToast()
  }

  // 安全的 toast 方法
  const showToast = (type, message) => {
    if (toast && toast[type]) {
      toast[type](message)
    }
  }

  return {
    success: (message) => showToast('success', message),
    error: (message) => showToast('error', message),
    info: (message) => showToast('info', message),
    warning: (message) => showToast('warning', message),
  }
}
