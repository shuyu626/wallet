import Web3 from "web3";

// 創建單一 Web3 實例
const web3Instance = new Web3(
  Web3.givenProvider || "wss://sepolia.infura.io/ws/v3/d22884a9fb084244a797863400097002"
);

/**
 * Web3 實例管理 composable
 * 確保整個應用使用同一個 Web3 實例
 */
export const useWeb3 = () => {
  return web3Instance;
};
