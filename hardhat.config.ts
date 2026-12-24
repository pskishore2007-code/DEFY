import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import * as dotenv from "dotenv";

dotenv.config();

const DEPLOYER_PRIVATE_KEY = process.env.DEPLOYER_PRIVATE_KEY;
if (DEPLOYER_PRIVATE_KEY && !/^(0x)?[0-9a-fA-F]{64}$/.test(DEPLOYER_PRIVATE_KEY.trim())) {
  throw new Error("DEPLOYER_PRIVATE_KEY must be a 32-byte hex testnet key or left blank for local deployment.");
}
const accounts =
  DEPLOYER_PRIVATE_KEY && DEPLOYER_PRIVATE_KEY.trim().length > 0
    ? [DEPLOYER_PRIVATE_KEY.trim().startsWith("0x") ? DEPLOYER_PRIVATE_KEY.trim() : `0x${DEPLOYER_PRIVATE_KEY.trim()}`]
    : [];

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    hardhat: {
      chainId: 31337,
    },
    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 31337,
    },
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || "https://rpc.sepolia.org",
      chainId: 11155111,
      accounts,
    },
    amoy: {
      url: process.env.AMOY_RPC_URL || "https://rpc-amoy.polygon.technology",
      chainId: 80002,
      accounts,
    },
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};

export default config;
