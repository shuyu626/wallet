<template>
  <!-- 帳戶列表 (添加滾動) -->
  <v-list class="d-flex flex-column ga-2 my-3" style="max-height: 400px; overflow-y: auto;">
    <v-list-item
      v-for="(wallet, index) in walletAddressFilter"
      :key="wallet.id"
      class="pa-3"
      :class="{ 'border-b': index !== walletAddressFilter.length - 1 }"
    >
      <div class="d-flex align-center ga-3 text-grey">
        <span class="text-subtitle-1 font-weight-medium">{{ wallet.address }}</span>
        <Button
          variant="text"
          size="small"
          :ripple="false"
          @click="copyAdress(wallet)"
        >
          <v-icon>mdi-content-copy</v-icon>
        </Button>
      </div>
      <div class="text-caption">餘額：{{ wallet.balance }} ETH</div>
      <template v-slot:prepend>
        <v-avatar color="amber-darken-1">
          <v-icon color="white" size="large">mdi-account</v-icon>
        </v-avatar>
      </template>
      <template v-slot:append>
        <Button
          color="amber-darken-1"
          icon="mdi-send"
          variant="text"
          @click="handleTransferClick(wallet)"
        >
          <v-icon>mdi-send</v-icon>
        </Button>
      </template>
    </v-list-item>
  </v-list>

  <!-- 輸入轉帳資訊之彈跳視窗 -->
  <v-dialog v-model="showTransactionDialog" max-width="600">
    <v-card title="轉帳">
      <v-card-text>
        <v-text-field
          v-model="toAddress"
          variant="outlined"
          density="comfortable"
          label="目的帳戶"
          placeholder="0x..."
          hint="請輸入有效的以太坊地址"
        ></v-text-field>
        <v-text-field
          v-model="transferAmount"
          variant="outlined"
          density="comfortable"
          label="數量 (ETH)"
          type="number"
          step="0.001"
          min="0"
          :hint="currentWallet ? `可用餘額: ${currentWallet.balance} ETH` : ''"
        ></v-text-field>
        <div class="d-flex justify-end ga-3 mt-3">
          <Button class="flex-grow-1" variant="tonal" :disabled="!toAddress || !transferAmount || isTransferring" :loading="isTransferring" color="indigo-darken-4" @click="handleTransfer">確認</Button>
          <Button class="flex-grow-1" variant="tonal" :disabled="isTransferring" @click="showTransactionDialog = !showTransactionDialog">取消</Button>
        </div>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>
<script setup>
import { Wallet } from '@ethereumjs/wallet'

// 使用統一的 Web3 實例
const web3 = useWeb3();
// Toast 通知
const toast = useToastNotification();

const showTransactionDialog = ref(false);
const formAddress = ref('');
const toAddress = ref(''); // 轉帳對象
const transferAmount = ref(null); // 轉帳數量
const currentWallet = ref(null); // 當前要轉帳的錢包
const isTransferring = ref(false); // 轉帳中狀態

// 接收父元件傳來的 wallets info 和解鎖狀態
const props = defineProps({
  wallets: Array,
  isUnlocked: Boolean
});

const emit = defineEmits(['unlock', 'refreshBalance']);

// 修改錢包地址呈現 (只負責格式化顯示,不查詢餘額)
const walletAddressFilter = computed(() => {
  if (!props.wallets || props.wallets.length === 0) {
    return [];
  }

  return props.wallets.map((item) => {
    const originalAddress = item.address;
    const head = item.address.slice(0, 8);
    const tail = item.address.slice(-8);
    const displayAddress = head + '......' + tail;

    return {
      ...item, // 包含所有原始屬性（包括 wallet 對象和 balance）
      address: displayAddress,
      originalAddress
    }
  })
})

// 複製地址
const copyAdress = (item) => {
  navigator.clipboard.writeText(item.originalAddress);
};

// 處理轉帳按鈕點擊
const handleTransferClick = (wallet) => {
  currentWallet.value = wallet;
  formAddress.value = wallet.originalAddress;

  // 如果已解鎖，直接顯示轉帳對話框
  if (props.isUnlocked) {
    showTransactionDialog.value = true;
  } else {
    // 如果未解鎖，觸發解鎖請求
    emit('unlock');
  }
}

// 驗證轉帳表單
const validateTransferForm = () => {
  // 驗證地址格式
  if (!web3.utils.isAddress(toAddress.value)) {
    toast.error('無效的以太坊地址');
    return false;
  }

  // 驗證金額
  const amount = parseFloat(transferAmount.value);
  if (isNaN(amount) || amount <= 0) {
    toast.error('請輸入有效的轉帳金額');
    return false;
  }

  // 檢查餘額是否足夠（簡單檢查，不含 gas fee）
  const currentBalance = parseFloat(currentWallet.value.balance);
  if (amount > currentBalance) {
    toast.error(`餘額不足。當前餘額: ${currentBalance} ETH`);
    return false;
  }

  return true;
}

// 傳入 wallet 進行轉帳
const handleTransfer = () => {
  if (!validateTransferForm()) {
    return;
  }

  if (currentWallet.value && currentWallet.value.wallet) {
    sendWithWallet(currentWallet.value.wallet, formAddress.value);
  }
}

// 使用 wallet 對象轉帳（已解鎖狀態）
const sendWithWallet = async(wallet, address) => {
  try {
    isTransferring.value = true
    // 直接使用 wallet 對象取得私鑰
    const privateKey = wallet.getPrivateKey();

    // 獲取帳戶交易次數
    const nonce = await web3.eth.getTransactionCount(address);
    // 預計轉帳的 gas 費
    const gasPrice = await web3.eth.getGasPrice();
    // 轉帳金額 以 wei 作為單位
    // JS 不適合大數計算，建議用 wei 單位進行操作
    const value = web3.utils.toWei(transferAmount.value, 'ether')
    const rawTx = {
      from: address, // 發送交易的帳戶地址
      to: toAddress.value,
      nonce, // 該帳戶已經發送的交易數量
      gasPrice, // 每單位 gas 的價格
      value,  // 要轉帳的以太幣數量
      data: '0x0000',  // 附加的資料欄位，通常用於呼叫合約或傳送訊息
    }

    // 估算交易需要的 gas，並把它加到交易裡
    let gas;
    try {
      gas = await web3.eth.estimateGas(rawTx);
    } catch (error) {
      // Gas 估算失敗通常表示交易會失敗（如餘額不足含 gas fee）
      throw new Error(`Gas 估算失敗: ${error.message}`);
    }
    rawTx.gas = gas

    // 2. 交易內容簽名
    const signedTx = await web3.eth.accounts.signTransaction(rawTx, privateKey);

    // 3. 發送已簽名的交易
    const sendTx = web3.eth.sendSignedTransaction(signedTx.rawTransaction);

    // 監聽交易 hash
    sendTx.on('transactionHash', (hash) => {
      console.log(`https://sepolia.etherscan.io/tx/${hash}`);
      toast.info(`交易已送出: ${hash.slice(0, 10)}...`);
    });

    // 監聽收據（第一次確認）
    sendTx.on('receipt', (receipt) => {
      console.log("交易已被打包（第 1 次確認）:", receipt.transactionHash);
    });

    // 監聽確認事件（Web3.js v4 中此事件可能不會觸發，除非特別配置）
    sendTx.on('confirmation', (confNumber, receipt) => {
      console.log(`第 ${confNumber} 個區塊確認`, receipt.transactionHash);
    });

    // 監聽錯誤
    sendTx.on('error', (error) => {
      console.error("交易錯誤:", error);
      toast.error(`交易失敗: ${error.message}`);
    });

    // 等待交易完成
    const receipt = await sendTx;
    console.log("交易收據:", receipt);

    // 關閉對話框並清空表單
    showTransactionDialog.value = false;
    toAddress.value = '';
    transferAmount.value = null;

    // 通知父組件刷新餘額
    emit('refreshBalance');

    // 顯示成功訊息
    toast.success('交易成功！');
  } catch (error) {
    console.error("轉帳錯誤:", error);
    // 顯示錯誤訊息
    toast.error(`轉帳失敗: ${error.message}`);
  } finally {
    isTransferring.value = false
  }
}
</script>