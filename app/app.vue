<template>
  <div class="h-screen bg-deep-purple-lighten-5">
    <v-container class="d-flex justify-center">
      <v-card class="w-100 w-md-75" variant="flat" style="max-width:500px;max-height: 600px;">
        <template v-slot:title>
          <div class="d-flex align-center ga-3">
            <v-icon>mdi-wallet</v-icon>
            <span class="text-h5 font-weight-black">我的錢包</span>
          </div>
        </template>
        <v-card-text>
          <div class="d-flex flex-column ga-3">
            <!-- 首次使用：顯示創建/導入按鈕 -->
            <div v-if="!hasWallet" class="d-flex ga-3">
              <Button color="deep-purple-lighten-2" @click="showCreateDialog = true">創建錢包</Button>
              <Button color="deep-purple-lighten-2" variant="outlined" @click="showImportDialog = true">導入錢包</Button>
            </div>

            <!-- 已有錢包但未解鎖：顯示解鎖按鈕 -->
            <div v-if="hasWallet && !isUnlocked" class="d-flex ga-3">
              <Button color="deep-purple-lighten-2" @click="showUnlockDialog = true">解鎖錢包</Button>
              <Button color="amber-darken-3" variant="outlined" @click="showForgotPasswordDialog = true">忘記密碼？</Button>
            </div>

            <!-- 已解鎖：顯示新增帳戶和鎖定按鈕 -->
            <div v-if="isUnlocked" class="d-flex ga-3">
              <Button color="amber-darken-4" @click="createNewAccount">新增帳戶</Button>
              <Button color="amber-darken-3" variant="outlined" prepend-icon="mdi-lock" @click="lockWallet">鎖定</Button>
            </div>

            <!-- 顯示助記詞（僅創建時一次） -->
            <v-card v-if="showMn" title="複製助記詞" variant="flat">
              <v-card-text>
                <v-alert type="warning" variant="tonal" class="mb-3">
                  請妥善保管助記詞，這是恢復錢包的唯一方式！
                </v-alert>
                <v-text-field
                  label="助記詞"
                  v-model="mnemonic"
                  readonly
                  append-icon="mdi-content-copy"
                  @click:append="copyMn"
                />
                <div class="text-end">
                  <Button color="deep-purple-darken-3" variant="tonal" @click="next">下一頁</Button>
                </div>
              </v-card-text>
            </v-card>
          </div>
          <AccountList :wallets="wallets" :isUnlocked="isUnlocked" @unlock="handleUnlockRequest" @refreshBalance="refreshAllBalances" />
        </v-card-text>
      </v-card>
    </v-container>

    <!-- 創建錢包對話框 -->
    <v-dialog v-model="showCreateDialog" max-width="600">
      <v-card title="創建錢包 - 設定密碼">
        <v-card-text>
          <v-form ref="createForm">
            <v-text-field
              v-model="password"
              variant="outlined"
              density="comfortable"
              label="密碼"
              type="password"
              autocomplete="one-time-code"
              :rules="[v => !!v || '密碼不可為空', v => v.length >= 6 || '密碼至少需要 6 個字元']"
            ></v-text-field>
          </v-form>
          <div class="d-flex justify-end ga-3">
            <Button class="flex-grow-1" variant="tonal" :disabled="!password || password.length < 6" color="deep-purple-darken-3" @click="createWallet">確認</Button>
            <Button class="flex-grow-1" variant="tonal" @click="showCreateDialog = false">取消</Button>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>

    <!-- 解鎖錢包對話框 -->
    <v-dialog v-model="showUnlockDialog" max-width="600">
      <v-card title="解鎖錢包">
        <v-card-text>
          <v-form>
            <v-text-field
              v-model="unlockPassword"
              variant="outlined"
              density="comfortable"
              label="密碼"
              type="password"
              autocomplete="one-time-code"
              @keyup.enter="unlockWallet"
            ></v-text-field>
          </v-form>
          <v-alert v-if="unlockError" type="error" variant="tonal" class="mt-3">{{ unlockError }}</v-alert>
          <div class="d-flex justify-end ga-3 mt-3">
            <Button class="flex-grow-1" variant="tonal" :disabled="!unlockPassword" color="deep-purple-darken-3" @click="unlockWallet">解鎖</Button>
            <Button class="flex-grow-1" variant="tonal" @click="showUnlockDialog = false">取消</Button>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>

    <!-- 導入錢包對話框 -->
    <v-dialog v-model="showImportDialog" max-width="600">
      <v-card title="導入錢包">
        <v-card-text>
          <v-form>
            <v-textarea
              v-model="importMnemonic"
              variant="outlined"
              density="comfortable"
              label="助記詞"
              rows="3"
              autocomplete="one-time-code"
            ></v-textarea>
            <v-text-field
              v-model="importPassword"
              variant="outlined"
              density="comfortable"
              label="設定密碼"
              type="password"
              autocomplete="one-time-code"
              :rules="[v => !!v || '密碼不可為空', v => v.length >= 6 || '密碼至少需要 6 個字元']"
            ></v-text-field>
          </v-form>
          <div class="d-flex justify-end ga-3">
            <Button class="flex-grow-1" variant="tonal" :disabled="!importMnemonic || !importPassword" color="deep-purple-darken-3" @click="importWallet">導入</Button>
            <Button class="flex-grow-1" variant="tonal" @click="showImportDialog = false">取消</Button>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>

    <!-- 驗證助記詞對話框 -->
    <v-dialog v-model="showInputMnDialog" max-width="600">
      <v-card title="驗證助記詞">
        <v-card-text>
          <v-textarea
            label="請輸入剛才的助記詞"
            v-model="mnemonicConfirmation"
            variant="outlined"
            density="comfortable"
            rows="3"
          ></v-textarea>
          <div class="text-end">
            <Button color="deep-purple-darken-3" variant="tonal" @click="confirmMn">確認</Button>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>

    <!-- 忘記密碼對話框 -->
    <v-dialog v-model="showForgotPasswordDialog" max-width="600">
      <v-card title="忘記密碼">
        <v-card-text>
          <v-alert type="warning" variant="tonal" class="mb-4">
            <div class="font-weight-bold mb-2">⚠️ 重要提醒</div>
            <div>忘記密碼後，需要使用助記詞來恢復錢包。</div>
            <div>恢復後將使用新密碼加密，原密碼將失效。</div>
          </v-alert>
          <v-form>
            <v-textarea
              v-model="resetMnemonic"
              variant="outlined"
              density="comfortable"
              label="助記詞"
              rows="3"
              autocomplete="one-time-code"
              placeholder="請輸入您的助記詞"
            ></v-textarea>
            <v-text-field
              v-model="resetPassword"
              variant="outlined"
              density="comfortable"
              label="設定新密碼"
              type="password"
              autocomplete="one-time-code"
              :rules="[v => !!v || '密碼不可為空', v => v.length >= 6 || '密碼至少需要 6 個字元']"
            ></v-text-field>
          </v-form>
          <v-alert v-if="resetError" type="error" variant="tonal" class="mt-3">{{ resetError }}</v-alert>
          <div class="d-flex justify-end ga-3 mt-3">
            <Button class="flex-grow-1" :disabled="!resetMnemonic || !resetPassword || resetPassword.length < 6" variant="tonal" color="deep-purple-darken-3" @click="resetWallet">重置錢包</Button>
            <Button class="flex-grow-1" variant="tonal" @click="showForgotPasswordDialog = false">取消</Button>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>

  </div>
</template>
<script setup>
import * as bip39 from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import { hdkey } from '@ethereumjs/wallet'

// Web3 實例 (統一管理)
const web3 = useWeb3();

// 加密功能 (統一管理)
const { encryptSeed, decryptSeed } = useCrypto();

// Toast 通知
const toast = useToastNotification();

// 狀態管理
const wallets = ref([])
const isLoading = ref(false) // 全局 loading 狀態

// 錢包狀態
const hasWallet = ref(false) // 是否已有錢包
const isUnlocked = ref(false) // 是否已解鎖
let seedInMemory = null // 解密後的 seed（僅存在記憶體）

// 對話框狀態
const showCreateDialog = ref(false)
const showUnlockDialog = ref(false)
const showImportDialog = ref(false)
const showInputMnDialog = ref(false)
const showMn = ref(false)
const showForgotPasswordDialog = ref(false)

// 表單數據
const mnemonic = ref('') // 助記詞（僅創建時顯示）
const mnemonicConfirmation = ref('') // 使用者輸入助記詞
const password = ref('') // 創建錢包密碼
const unlockPassword = ref('') // 解鎖密碼
const unlockError = ref('') // 解鎖錯誤訊息
const importMnemonic = ref('') // 導入助記詞
const importPassword = ref('') // 導入密碼
const resetMnemonic = ref('') // 重置用助記詞
const resetPassword = ref('') // 重置新密碼
const resetError = ref('') // 重置錯誤訊息

// 創建錢包
const createWallet = async () => {
  // 生成助記詞
  mnemonic.value = bip39.generateMnemonic(wordlist)

  // 顯示助記詞
  showCreateDialog.value = false
  showMn.value = true
}

// 複製助記詞
const copyMn = () => {
  navigator.clipboard.writeText(mnemonic.value)
  toast.success('已複製到剪貼簿')
}

// 下一步：驗證助記詞
const next = () => {
  showInputMnDialog.value = true
  showMn.value = false
}

// 確認助記詞並完成創建
const confirmMn = async () => {
  if (mnemonic.value !== mnemonicConfirmation.value) {
    toast.error('助記詞不正確，請重新輸入')
    return
  }

  showInputMnDialog.value = false

  // 將助記詞轉為 seed
  const seed = bip39.mnemonicToSeedSync(mnemonic.value)

  // 加密 seed
  const encryptedSeed = await encryptSeed(seed, password.value)

  // 存儲加密的 seed 和帳戶數量
  localStorage.setItem('encryptedSeed', encryptedSeed)
  localStorage.setItem('accountCount', '0') // 初始為 0，等待創建第一個帳戶

  // 自動解鎖
  seedInMemory = seed
  isUnlocked.value = true
  hasWallet.value = true

  // 清空密碼和助記詞
  password.value = ''
  mnemonic.value = ''
  mnemonicConfirmation.value = ''

  // 自動創建第一個帳戶
  await createNewAccount()

  toast.success('錢包創建成功！')
}

// 從 seed 生成 Ethereum 錢包帳號
const deriveAccount = (seed, index) => {
  const hdWallet = hdkey.EthereumHDKey.fromMasterSeed(seed)
  const keyPair = hdWallet.derivePath(`m/44'/60'/0'/0/${index}`)
  const wallet = keyPair.getWallet()
  return {
    id: index,
    address: wallet.getAddressString(),
    wallet: wallet
  }
}

// 獲取帳戶餘額
const getBalance = async (address) => {
  try {
    const balance = await web3.eth.getBalance(address)
    return web3.utils.fromWei(balance, 'ether')
  } catch (error) {
    console.error('獲取餘額失敗:', error)
    return '0'
  }
}

// 創建新帳戶
const createNewAccount = async () => {
  if (!isUnlocked.value || !seedInMemory) {
    toast.error('請先解鎖錢包')
    return
  }

  try {
    isLoading.value = true
    const accountCount = parseInt(localStorage.getItem('accountCount') || '0')
    const account = deriveAccount(seedInMemory, accountCount)
    const balance = await getBalance(account.address)

    wallets.value.push({
      id: account.id,
      address: account.address,
      balance: balance,
      wallet: account.wallet // 保存 wallet 對象用於轉帳
    })

    // 更新帳戶數量
    localStorage.setItem('accountCount', (accountCount + 1).toString())

    toast.success(`帳戶 ${accountCount + 1} 創建成功！`)
  } finally {
    isLoading.value = false
  }
}
// 導入錢包
const importWallet = async () => {
  try {
    // 驗證助記詞
    if (!bip39.validateMnemonic(importMnemonic.value, wordlist)) {
      toast.error('助記詞格式不正確')
      return
    }

    // 將助記詞轉為 seed
    const seed = bip39.mnemonicToSeedSync(importMnemonic.value)

    // 加密 seed
    const encryptedSeed = await encryptSeed(seed, importPassword.value)

    // 存儲加密的 seed
    localStorage.setItem('encryptedSeed', encryptedSeed)
    localStorage.setItem('accountCount', '0')

    // 自動解鎖
    seedInMemory = seed
    isUnlocked.value = true
    hasWallet.value = true

    // 清空表單
    importMnemonic.value = ''
    importPassword.value = ''
    showImportDialog.value = false

    // 自動創建第一個帳戶
    await createNewAccount()

    toast.success('錢包導入成功！')
  } catch (error) {
    console.error('導入失敗:', error)
    toast.error('導入失敗，請檢查助記詞')
  }
}

// 解鎖錢包
const unlockWallet = async () => {
  try {
    isLoading.value = true
    const encryptedSeed = localStorage.getItem('encryptedSeed')
    if (!encryptedSeed) {
      unlockError.value = '未找到錢包數據'
      return
    }

    // 解密 seed
    const seed = await decryptSeed(encryptedSeed, unlockPassword.value)
    if (!seed) {
      unlockError.value = '密碼錯誤'
      return
    }

    // 存到記憶體
    seedInMemory = seed
    isUnlocked.value = true
    showUnlockDialog.value = false
    unlockPassword.value = ''
    unlockError.value = ''

    // 載入所有帳戶
    await loadAllAccounts()

    toast.success('解鎖成功！')
  } catch (error) {
    console.error('解鎖失敗:', error)
    unlockError.value = '解鎖失敗，請重試'
  } finally {
    isLoading.value = false
  }
}

// 載入所有帳戶
const loadAllAccounts = async () => {
  if (!seedInMemory) return

  const accountCount = parseInt(localStorage.getItem('accountCount') || '0')

  // 並行獲取所有帳戶的餘額
  const accountPromises = Array.from({ length: accountCount }, async (_, i) => {
    const account = deriveAccount(seedInMemory, i)
    const balance = await getBalance(account.address)
    return {
      id: account.id,
      address: account.address,
      balance: balance,
      wallet: account.wallet // 保存 wallet 對象用於轉帳
    }
  })

  wallets.value = await Promise.all(accountPromises)
}

// 重置錢包（忘記密碼）
const resetWallet = async () => {
  try {
    // 驗證助記詞
    if (!bip39.validateMnemonic(resetMnemonic.value, wordlist)) {
      resetError.value = '助記詞格式不正確'
      return
    }

    // 清除舊的錢包數據
    localStorage.removeItem('encryptedSeed')
    localStorage.removeItem('accountCount')

    // 將助記詞轉為 seed
    const seed = bip39.mnemonicToSeedSync(resetMnemonic.value)

    // 用新密碼加密 seed
    const encryptedSeed = await encryptSeed(seed, resetPassword.value)

    // 存儲新的加密 seed
    localStorage.setItem('encryptedSeed', encryptedSeed)
    localStorage.setItem('accountCount', '0')

    // 自動解鎖
    seedInMemory = seed
    isUnlocked.value = true
    hasWallet.value = true

    // 清空表單
    resetMnemonic.value = ''
    resetPassword.value = ''
    resetPasswordConfirm.value = ''
    resetError.value = ''
    showForgotPasswordDialog.value = false

    // 自動創建第一個帳戶
    await createNewAccount()

    toast.success('錢包已成功重置！使用新密碼已生效。')
  } catch (error) {
    console.error('重置失敗:', error)
    resetError.value = '重置失敗，請檢查助記詞是否正確'
  }
}

// 鎖定錢包
const lockWallet = () => {
  // 清除記憶體中的 seed
  seedInMemory = null
  isUnlocked.value = false
  wallets.value = []

  toast.success('錢包已鎖定')
}

// 處理從 AccountList 發出的解鎖請求
const handleUnlockRequest = () => {
  showUnlockDialog.value = true
}

// 刷新所有帳戶餘額
const refreshAllBalances = async () => {
  if (!wallets.value.length) return

  // 並行更新所有帳戶餘額
  await Promise.all(
    wallets.value.map(async (wallet) => {
      wallet.balance = await getBalance(wallet.address)
    })
  )
}

// 檢查錢包狀態
const checkWalletStatus = () => {
  const encryptedSeed = localStorage.getItem('encryptedSeed')
  hasWallet.value = !!encryptedSeed
}

// 初始化
onMounted(() => {
  checkWalletStatus()
})
</script>