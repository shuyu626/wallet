<template>
  <div>
    <h1>用戶訊息</h1>
    <p>地址：{{ address }}</p>
    <p>私鑰：{{ privateKey }}</p>
    <p>餘額：{{ mount }}</p>
    <h1>轉帳操作</h1>
    <button @click="send">開始轉帳</button>
    <hr>
  </div>
</template>
<script setup>
import Web3 from "web3";
// 創建 web3 實例
// wss://sepolia. infura.io/ws/v3/d22884a9fb084244a797863400097002 是指定的以太坊節點地址連接到以太坊網絡
const web3 = new Web3(Web3.givenProvider || "wss://sepolia.infura.io/ws/v3/d22884a9fb084244a797863400097002");
// 創建帳號，只要執行一次就會創建一個新帳號
// const account = web3.eth.accounts.create('000000')
// console.log(account)

const address = ref("0xFCaCc01A4D4512f748632D8B5cb97D0eEee5F8b8")
const privateKey = ref("0x820375f5d215d1a1235a43e1e2f97bec988b5d349f170ded4a2e609b3a893912")
// 獲取餘額 
const mount = ref(0)
// web3.eth.getBalance(address.value) 返回的是一個 Promise
web3.eth.getBalance(address.value).then((res)=>{
  mount.value = Web3.utils.fromWei(res, 'ether') // 餘額
})

// 單位轉換
// ether 轉換成 wei
const num1 = Web3.utils.toWei('0.3', 'ether')
const num2 = web3.utils.toWei('0.3', 'ether')

// wei 轉換成 ether
const num3 = web3.utils.fromWei('30000000000000000000', 'ether')

// 轉帳操作
const send = async() => {
  // 1. 建立轉帳參數
  // 獲取帳戶交易次數
  const nonce = await web3.eth.getTransactionCount(address.value);
  // 預計轉帳的 gas 費
  const gasPrice = await web3.eth.getGasPrice();
  // 轉帳金額 以 wei 作為單位
  const value = web3.utils.toWei("0.005", 'ether')
  
  const rawTx = {
    from: address.value, // 發送交易的帳戶地址
    to: '0xC1df84ceeFc7F492A72bA6cf94972739DA97dB99', // 接收交易的帳戶地址
    nonce, // 該帳戶已經發送的交易數量
    gasPrice, // 每單位 gas 的價格
    value,  // 要轉帳的以太幣數量
    data: '0x0000',  // 附加的資料欄位，通常用於呼叫合約或傳送訊息
  }
  
  // 估算交易需要的 gas，並把它加到交易裡
  const gas = await web3.eth.estimateGas(rawTx);
  rawTx.gas = gas

  // 2. 交易內容簽名
  // 使用 web3.eth.accounts.signTransaction 簽名
  const signedTx = await web3.eth.accounts.signTransaction(rawTx, privateKey.value);
  console.log("已簽名的交易:", signedTx)


  // 3. 發送已簽名的交易
  const sendTx = web3.eth.sendSignedTransaction(signedTx.rawTransaction);

  // 監聽交易 hash
  sendTx.on('transactionHash', (hash) => {
    console.log("交易 Hash:", hash);
    console.log(`https://sepolia.etherscan.io/tx/${hash}`);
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
  });

  // 等待交易完成
  const receipt = await sendTx;
  console.log("交易收據:", receipt);

  // // 教學影片原本寫法（webpack 寫法，已過時，vite 無法使用）
  // // 私鑰轉換成 hex 格式
  // const pKey = Buffer(privateKey.value.slice(2),"hex");
  // // ethereumjs.tx 實現私鑰加密
  // const tx = new Tx(rawTx);
  // tx.sign(pKey);
  // // 生成 serializedTx
  // const serializedTx = '0x' + tx.serialize().toString("hex");
  // const trans = web3.eth.sendSignedTransaction(serializedTx);

  // // // 只要轉帳就立刻調用
  // trans.on('transactionHash', (txid) => {
  //   console.log(txid)
  //   console.log(`https://sepolia.etherscan.io/tx/${txid}`)
  // })
  // // // 第一個節點確認了事件才會觸發
  // trans.on("receipt", (res) => {
  //   console.log("第一個節點確認", res);
  // })
  // // // 其他節點確認了事件才會觸發
  // trans.on("confirmation", (res) => {
  //   console.log("節點確認", res);
  // })
}
</script>