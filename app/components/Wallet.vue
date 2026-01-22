<template>
  <div class="h-screen bg-deep-purple-lighten-5">
    <v-container class="d-flex justify-center">
      <v-card title="我的錢包" class="w-md-75" variant="flat" style="max-width:500px;max-height: 600px;">
        <v-card-text >
          <div class="d-flex flex-column ga-3">
            <div class="d-flex ga-3">
              <Button color="indigo-darken-4" @click="showCreateDialog = !showCreateDialog">建立錢包</Button>
              <Button color="indigo-lighten-1">導入錢包</Button>
            </div>
            <v-card v-if="showMn" title="複製助記詞" variant="flat">
              <v-card-text>
                <v-text-field
                label="助記詞"
                v-model="mnemonic"
                readonly
                append-icon="mdi-content-copy"
                @click:append="copyMn"
                />
                <div class="text-end">
                  <Button color="indigo-darken-4" variant="tonal" @click="next">下一頁</Button>
                </div>
              </v-card-text>
            </v-card>
          </div>
          <AccountList :wallets="wallets" />
        </v-card-text>
      </v-card>
    </v-container>
    <v-dialog v-model="showCreateDialog" max-width="600">
      <v-card title="請輸入密碼">
        <v-card-text>
          <v-form>
            <v-text-field v-model="password" variant="outlined" density="comfortable" label="密碼"></v-text-field>
          </v-form>
          <div class="d-flex justify-end ga-3">
            <Button class="flex-grow-1" variant="tonal" :disabled="!password" color="indigo-darken-4" @click="confirmPassword">確認</Button>
            <Button class="flex-grow-1" variant="tonal" @click="showCreateDialog = !showCreateDialog">取消</Button>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>
    <v-dialog v-model="showInputMnDialog" max-width="600">
      <v-card title="輸入助記詞">
        <v-card-text>
          <v-text-field label="助記詞" v-model="mnemonicConfirmation"></v-text-field>
          <div class="text-end">
            <Button color="indigo-darken-4" variant="tonal" @click="confirmMn">確認</Button>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>
    <Snackbar v-model="snackbar"/>
  </div>
</template>
<script setup>
import Web3 from "web3";
import * as bip39 from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import { hdkey } from '@ethereumjs/wallet'
// 加載錢包數據
const wallets = ref([])
const snackbar = ref(true)

const mnemonic = ref(''); // 助記詞
const mnemonicConfirmation = ref(''); // 使用者輸入助記詞
const password = ref(''); // 密碼`
const showCreateDialog = ref(false);
const showInputMnDialog = ref(false);
const showMn = ref(false);
const web3 = new Web3(Web3.givenProvider || "wss://sepolia.infura.io/ws/v3/d22884a9fb084244a797863400097002");
const confirmPassword = async() => {
  // 建立助記詞
  const walletInfoStr = localStorage.getItem('walletInfo');
  const walletInfo = JSON.parse(walletInfoStr);
  
  // 若 localstorage 無錢包資訊才重新生成助記詞（一個助記詞可以生成很多不同的錢包地址）
  mnemonic.value = walletInfo ? walletInfo[0]["mnemonic"] : bip39.generateMnemonic(wordlist);

  if (walletInfo) {
    confirmMn();
  } else {
    showMn.value = true;
  }
  showCreateDialog.value = false;
}
// 助記詞錄製到剪貼簿
const copyMn = () => {
  navigator.clipboard.writeText(mnemonic.value);
}
const next = () => {
  showInputMnDialog.value = !showInputMnDialog.value;
  showMn.value = !showMn.value;
}
// 驗證助記詞並建立錢包
const confirmMn = async() => {
  showInputMnDialog.value = false;
  const storeWallet = JSON.parse(localStorage.getItem('walletInfo')) || [];
  if(mnemonic.value !== mnemonicConfirmation.value && storeWallet.length === 0){
    return
  }
  const addressIndex = storeWallet.length === 0 ? 0 : storeWallet.length;

  // 助記詞生成 seed（二進位）
  const seed = bip39.mnemonicToSeedSync(mnemonic.value);
  // seed 建立 HD Wallet 根節點
  let hdWallet = hdkey.EthereumHDKey.fromMasterSeed(seed);

  // 生成錢包中在 m/44'/60'/0'/0/i 路徑的 keypair
  const keyPair = hdWallet.derivePath(`m/44'/60'/0'/0/${addressIndex}`);
  const wallet = keyPair.getWallet();
  // 取得錢包地址
  const lowerCaseAddress = wallet.getAddressString(); 
  // 導出 keystore
  const keyStore = await wallet.toV3(password.value);
  const walletObj = {
    id: addressIndex,
    address: lowerCaseAddress,
    keyStore,
    mnemonic:mnemonic.value,
    balance: 0
  }
  storeWallet.push(walletObj)
  localStorage.setItem('walletInfo', JSON.stringify(storeWallet))
  loadWallets()
}


const loadWallets = () => {
  try {
    const walletInfoStr = localStorage.getItem('walletInfo')
    if (walletInfoStr) {
      wallets.value = JSON.parse(walletInfoStr)
    }
  } catch (error) {
    console.error('加載錢包失敗:', error)
  }
}
onMounted(()=>{
  loadWallets()
})
</script>
<!-- 
<template>
  <div class="d-flex flex-column ga-3">
    <div class="d-flex ga-3">
      <Button color="indigo-darken-4" @click="showCreateDialog = !showCreateDialog">建立錢包</Button>
      <Button color="indigo-lighten-1">導入錢包</Button>
    </div>
    <v-card v-if="showMn" title="複製助記詞" variant="flat">
      <v-card-text>
        <v-text-field
        label="助記詞"
        v-model="mnemonic"
        readonly
        append-icon="mdi-content-copy"
        @click:append="copyMn"
        />
        <div class="text-end">
          <Button color="indigo-darken-4" variant="tonal" @click="next">下一頁</Button>
        </div>
      </v-card-text>
    </v-card>
  </div>
  <v-dialog v-model="showCreateDialog" max-width="600">
    <v-card title="請輸入密碼">
      <v-card-text>
        <v-form>
          <v-text-field v-model="password" variant="outlined" density="comfortable" label="密碼"></v-text-field>
        </v-form>
        <div class="d-flex justify-end ga-3">
          <Button class="flex-grow-1" variant="tonal" :disabled="!password" color="indigo-darken-4" @click="confirmPassword">確認</Button>
          <Button class="flex-grow-1" variant="tonal" @click="showCreateDialog = !showCreateDialog">取消</Button>
        </div>
      </v-card-text>
    </v-card>
  </v-dialog>
  <v-dialog v-model="showInputMnDialog" max-width="600">
    <v-card title="輸入助記詞">
      <v-card-text>
        <v-text-field label="助記詞" v-model="mnemonicConfirmation"></v-text-field>
        <div class="text-end">
          <Button color="indigo-darken-4" variant="tonal" @click="confirmMn">確認</Button>
        </div>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>
<script setup>
import Web3 from "web3";
import * as bip39 from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import { hdkey } from '@ethereumjs/wallet'
const mnemonic = ref(''); // 助記詞
const mnemonicConfirmation = ref(''); // 使用者輸入助記詞
const password = ref(''); // 密碼
const showCreateDialog = ref(false);
const showInputMnDialog = ref(false);
const showMn = ref(false);
const web3 = new Web3(Web3.givenProvider || "wss://sepolia.infura.io/ws/v3/d22884a9fb084244a797863400097002");
const confirmPassword = async() => {
  // 建立助記詞
  const walletInfoStr = localStorage.getItem('walletInfo');
  const walletInfo = JSON.parse(walletInfoStr);
  // 若 localstorage 無錢包資訊才重新生成助記詞（一個助記詞可以生成很多不同的錢包地址）
  mnemonic.value = walletInfo ? walletInfo[0]["mnemonic"] : bip39.generateMnemonic(wordlist);

  if (walletInfo) {
    confirmMn();
  } else {
    showMn.value = true;
  }
  showCreateDialog.value = false;
}
// 助記詞錄製到剪貼簿
const copyMn = () => {
  navigator.clipboard.writeText(mnemonic.value);
}
const next = () => {
  showInputMnDialog.value = !showInputMnDialog.value;
  showMn.value = !showMn.value;
}
// 驗證助記詞並建立錢包
const confirmMn = async() => {
  showInputMnDialog.value = false;
  const storeWallet = JSON.parse(localStorage.getItem('walletInfo')) || [];
  if(mnemonic.value !== mnemonicConfirmation.value && storeWallet.length === 0){
    return
  }
  const addressIndex = storeWallet.length === 0 ? 0 : storeWallet.length;
  const hdWallet = hdkey.EthereumHDKey.fromMnemonic(
    mnemonic.value,
  );
  // 生成錢包中在 m/44'/60'/0'/0/i 路徑的 keypair
  const keyPair = hdWallet.derivePath(`m/44'/60'/0'/0/${addressIndex}`);
  const wallet = keyPair.getWallet();
  // 取得錢包地址
  const lowerCaseAddress = wallet.getAddressString(); 
  // 取得錢包校驗地址（經過 EIP-55 checksum 的地址）
  const checkAddress = wallet.getChecksumAddressString()
  // 取得私鑰
  const privateKey = wallet.getPrivateKeyString();
  // 導出 keystore
  const keyStore = await wallet.toV3(password.value);
  const walletObj = {
    id: addressIndex,
    address: lowerCaseAddress,
    keyStore,
    balance: 0
  }
  storeWallet.push(walletObj)
  localStorage.setItem('walletInfo', JSON.stringify(storeWallet))
}

</script>
<style scoped lang="scss">
</style> -->
