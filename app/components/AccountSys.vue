<template>
  <h1>助記詞</h1>
  <p>{{ mnemonic }}</p>
  <p>帳號地址：0x075feaa80a292ab95bdf2ec208e565c850c8f8c7</p>
</template>
<script setup>
import Web3 from "web3";

import * as bip39 from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import { Wallet ,hdkey } from '@ethereumjs/wallet'
// 建立助記詞(生成12個單詞)
// const mnemonic = bip39.generateMnemonic(wordlist);
// console.log(mnemonic); 
const mnemonic = ref('spin cactus length render dumb good mom little news vivid author display')
const web3 = new Web3(Web3.givenProvider || "wss://sepolia.infura.io/ws/v3/d22884a9fb084244a797863400097002");

// 生成密鑰對 keypair
const genMnemonic = async() => {
  // 助記詞 → seed → HD Wallet
  const hdWallet = hdkey.EthereumHDKey.fromMnemonic(
    mnemonic.value,
  );
  // 生成錢包中在 m/44'/60'/0'/0/i 路徑的 keypair
  const keyPair = hdWallet.derivePath("m/44'/60'/0'/0/0");
  // 從 HD Wallet 根節點取出一個實際的「單一 wallet」物件
  const wallet = keyPair.getWallet();

  // 取得錢包地址
  const lowerCaseAddress = wallet.getAddressString(); 
  // 取得錢包校驗地址（經過 EIP-55 checksum 的地址）
  const checkAddress = wallet.getChecksumAddressString();
  // 取得私鑰
  const priKey = wallet.getPrivateKeyString();
  // 導出 keystore
  // wallet
  const keyStore = await wallet.toV3('123');

  // 通過 keystore 反向推出帳戶資訊
  // wallet
  const account2 = await Wallet.fromV3(keyStore,'123');

  // 透過私鑰獲取地址
  const priKey2 =  wallet.getPrivateKey();
  const wallet2 = Wallet.fromPrivateKey(priKey2);
  const lowerCaseAddress2 = wallet2.getAddressString();
}
genMnemonic();

// const genMnemonic = async() => {
//   // 助記詞 → seed → HD Wallet
//   const hdWallet = hdkey.EthereumHDKey.fromMnemonic(
//     mnemonic.value,
//   );
//   // 從 HD Wallet 根節點取出一個實際的「單一 wallet」物件
//   const wallet = hdWallet.getWallet();
//   // 取得錢包地址
//   const lowerCaseAddress = wallet.getAddressString();
//   // 取得錢包校驗地址（經過 EIP-55 checksum 的地址）
//   const checkAddress = wallet.getChecksumAddressString()
//   // 取得私鑰
//   const priKey = wallet.getPrivateKeyString();

//   // 導出 keystore
//   // 1. web3js
//   const keystore = await web3.eth.accounts.encrypt(priKey, '123')
//   console.log(keystore)

//   // 2. wallet
//   const keyStore = await wallet.toV3('123');
//   console.log(keyStore);

//   // 通過 keystore 反向推出帳戶資訊
//   // 1. web3js
//   const account = await web3.eth.accounts.decrypt(keyStore,'123')
//   console.log(account)

//   // 2. wallet
//   const account2 = await Wallet.fromV3(keyStore,'123')
//   console.log(account2)
//   console.log(account2.getPrivateKeyString())
// }
</script>