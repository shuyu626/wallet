/**
 * 加密相關功能 composable
 * 提供 seed 加密/解密功能，使用 Web Crypto API
 */

/**
 * 從密碼派生加密金鑰
 * @param {string} password - 用戶密碼
 * @param {Uint8Array} salt - 鹽值
 * @returns {Promise<CryptoKey>} 派生的加密金鑰
 */
const deriveKey = async (password, salt) => {
  // 密碼轉換成位元組（Uint8Array / ArrayBuffer）
  const encoder = new TextEncoder()
  const passwordBuffer = encoder.encode(password)

  // 導入密碼作為 key material
  const keyMaterial = await crypto.subtle.importKey(
    'raw', // 原始資料
    passwordBuffer, // 編碼的密碼
    'PBKDF2',
    false, // 金鑰不可被匯出
    ['deriveBits', 'deriveKey'] // 允許用來推導金鑰
  )

  // 使用 PBKDF2 派生加密金鑰
  return await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt, // 讓相同密碼產生不同金鑰，防止彩虹表與預先計算攻擊
      iterations: 100000, // 增加暴力破解成本
      hash: 'SHA-256' // 雜湊演算法
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 }, // 使用 AES-GCM，金鑰長度256 bits
    false, // 金鑰不可被匯出
    ['encrypt', 'decrypt'] // 只能用來加解密
  )
}

/**
 * 加密 seed
 * @param {Uint8Array} seed - 要加密的 seed
 * @param {string} password - 用戶密碼
 * @returns {Promise<string>} Base64 編碼的加密數據
 */
export const encryptSeed = async (seed, password) => {
  try {
    // 生成隨機 salt 和 IV
    // salt - 給 PBKDF2 用，避免相同密碼產生相同金鑰（解密時需使用同一個 salt）
    // iv - AES-GCM 的 nonce，同一把金鑰下不可重複（通常用隨機值產生）
    const salt = crypto.getRandomValues(new Uint8Array(16))
    const iv = crypto.getRandomValues(new Uint8Array(12))

    // 派生金鑰
    const key = await deriveKey(password, salt)

    // 用 AES-GCM 加密 seed
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      seed
    )

    // 組合 salt + iv + encrypted data
    const encryptedArray = new Uint8Array(encrypted)
    const result = new Uint8Array(salt.length + iv.length + encryptedArray.length)
    result.set(salt, 0)
    result.set(iv, salt.length)
    result.set(encryptedArray, salt.length + iv.length)

    // 轉為 base64 字串（方便儲存／傳輸，適合小型資料如 seed）
    return btoa(String.fromCharCode(...result))
  } catch (error) {
    console.error('加密失敗:', error)
    throw error
  }
}

/**
 * 解密 seed
 * @param {string} encryptedSeed - Base64 編碼的加密數據
 * @param {string} password - 用戶密碼
 * @returns {Promise<Uint8Array|null>} 解密後的 seed，失敗返回 null
 */
export const decryptSeed = async (encryptedSeed, password) => {
  try {
    // 從 base64 解碼
    const encryptedData = Uint8Array.from(atob(encryptedSeed), c => c.charCodeAt(0))

    // 提取 salt、iv 和加密數據
    const salt = encryptedData.slice(0, 16)
    const iv = encryptedData.slice(16, 28)
    const data = encryptedData.slice(28)

    // 派生金鑰
    const key = await deriveKey(password, salt)

    // 解密
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      data
    )

    return new Uint8Array(decrypted)
  } catch (error) {
    console.error('解密失敗:', error)
    return null
  }
}

/**
 * 加密相關功能 composable
 * @returns {Object} 加密/解密函數
 */
export const useCrypto = () => {
  return {
    encryptSeed,
    decryptSeed
  }
}
