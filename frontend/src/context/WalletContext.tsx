"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ethers } from "ethers";
import {
  CONTRACT_ADDRESSES,
  DEFAULT_CHAIN_ID,
  MOCK_USDC_ABI,
  SUPPORTED_TESTNETS,
  USDC_DECIMALS,
  isDeployedAddress,
  parseUsdc,
} from "@/lib/contracts";

interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

interface WalletContextValue {
  address: string | null;
  chainId: number | null;
  networkName: string;
  isTestnet: boolean;
  isConnected: boolean;
  isConnecting: boolean;
  isDemoMode: boolean;
  usdcBalance: number;
  ethBalance: string;
  hasMetaMask: boolean;
  error: string | null;
  connect: () => Promise<void>;
  connectDemo: () => void;
  disconnect: () => void;
  switchToTestnet: (targetChainId?: number) => Promise<void>;
  mintFaucet: (amount?: number) => Promise<string | null>;
  refreshBalances: () => Promise<void>;
  getSigner: () => Promise<ethers.Signer | null>;
  adjustDemoUsdc: (delta: number) => void;
}

const WalletContext = createContext<WalletContextValue | undefined>(undefined);

const DEMO_WALLET_ADDRESS = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [usdcBalance, setUsdcBalance] = useState<number>(0);
  const [ethBalance, setEthBalance] = useState<string>("0.0000");
  const [hasMetaMask, setHasMetaMask] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isConnected = Boolean(address);
  const networkInfo = chainId ? SUPPORTED_TESTNETS[chainId] : undefined;
  const isTestnet = Boolean(networkInfo);
  const networkName = networkInfo
    ? networkInfo.shortName
    : chainId
      ? `Unsupported (${chainId})`
      : isDemoMode
        ? "Sepolia (Demo)"
        : "Not Connected";

  const refreshBalances = useCallback(async () => {
    if (!address) return;
    if (isDemoMode || !window.ethereum) {
      return;
    }

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const nativeBal = await provider.getBalance(address);
      setEthBalance(Number(ethers.formatEther(nativeBal)).toFixed(4));

      if (isDeployedAddress(CONTRACT_ADDRESSES.mockUsdc)) {
        const usdc = new ethers.Contract(CONTRACT_ADDRESSES.mockUsdc, MOCK_USDC_ABI, provider);
        const rawBal: bigint = await usdc.balanceOf(address);
        setUsdcBalance(Number(ethers.formatUnits(rawBal, USDC_DECIMALS)));
      }
    } catch {
      // Keep last known balance on transient RPC errors
    }
  }, [address, isDemoMode]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setHasMetaMask(Boolean(window.ethereum));

    const eth = window.ethereum;
    if (!eth) return;

    const handleAccountsChanged = (accounts: unknown) => {
      const list = Array.isArray(accounts) ? (accounts as string[]) : [];
      if (list.length === 0) {
        setAddress(null);
        setIsDemoMode(false);
        setUsdcBalance(0);
        setEthBalance("0.0000");
      } else {
        setAddress(ethers.getAddress(list[0]));
        setIsDemoMode(false);
      }
    };

    const handleChainChanged = (hexChainId: unknown) => {
      if (typeof hexChainId === "string") {
        setChainId(parseInt(hexChainId, 16));
      }
    };

    eth.on?.("accountsChanged", handleAccountsChanged);
    eth.on?.("chainChanged", handleChainChanged);

    return () => {
      eth.removeListener?.("accountsChanged", handleAccountsChanged);
      eth.removeListener?.("chainChanged", handleChainChanged);
    };
  }, []);

  useEffect(() => {
    if (address && !isDemoMode) {
      refreshBalances();
    }
  }, [address, chainId, isDemoMode, refreshBalances]);

  const connect = useCallback(async () => {
    setError(null);
    if (typeof window === "undefined" || !window.ethereum) {
      // Fallback gracefully to demo wallet if MetaMask is not installed
      setAddress(DEMO_WALLET_ADDRESS);
      setChainId(DEFAULT_CHAIN_ID);
      setIsDemoMode(true);
      setUsdcBalance(1250);
      setEthBalance("0.4200");
      setError("MetaMask not detected — connected in interactive Demo Wallet mode.");
      return;
    }

    setIsConnecting(true);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = (await provider.send("eth_requestAccounts", [])) as string[];
      if (!accounts || accounts.length === 0) {
        throw new Error("No MetaMask accounts authorized.");
      }
      const network = await provider.getNetwork();
      setAddress(ethers.getAddress(accounts[0]));
      setChainId(Number(network.chainId));
      setIsDemoMode(false);
      if (!isDeployedAddress(CONTRACT_ADDRESSES.mockUsdc)) setUsdcBalance(0);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to connect MetaMask.";
      setError(msg);
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const connectDemo = useCallback(() => {
    setError(null);
    setAddress(DEMO_WALLET_ADDRESS);
    setChainId(DEFAULT_CHAIN_ID);
    setIsDemoMode(true);
    setUsdcBalance(1250);
    setEthBalance("0.4200");
  }, []);

  const disconnect = useCallback(() => {
    setAddress(null);
    setChainId(null);
    setIsDemoMode(false);
    setUsdcBalance(0);
    setEthBalance("0.0000");
    setError(null);
  }, []);

  const switchToTestnet = useCallback(async (targetChainId = DEFAULT_CHAIN_ID) => {
    const net = SUPPORTED_TESTNETS[targetChainId];
    if (!net) return;
    if (isDemoMode || !window.ethereum) {
      setChainId(targetChainId);
      return;
    }

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: net.chainIdHex }],
      });
      setChainId(targetChainId);
    } catch (err: unknown) {
      const code = (err as { code?: number })?.code;
      if (code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: net.chainIdHex,
              chainName: net.name,
              rpcUrls: [net.rpcUrl],
              nativeCurrency: net.nativeCurrency,
              blockExplorerUrls: net.explorerUrl ? [net.explorerUrl] : undefined,
            },
          ],
        });
        setChainId(targetChainId);
      } else {
        setError("Could not switch network in MetaMask.");
      }
    }
  }, [isDemoMode]);

  const getSigner = useCallback(async (): Promise<ethers.Signer | null> => {
    if (isDemoMode || typeof window === "undefined" || !window.ethereum) {
      return null;
    }
    const provider = new ethers.BrowserProvider(window.ethereum);
    return provider.getSigner();
  }, [isDemoMode]);

  const mintFaucet = useCallback(
    async (amount = 1000): Promise<string | null> => {
      setError(null);
      if (!address) {
        setError("Connect a wallet first to mint testnet MockUSDC.");
        return null;
      }

      if (!isDemoMode && window.ethereum && isDeployedAddress(CONTRACT_ADDRESSES.mockUsdc)) {
        try {
          const signer = await getSigner();
          if (!signer) throw new Error("No signer available");
          const usdc = new ethers.Contract(CONTRACT_ADDRESSES.mockUsdc, MOCK_USDC_ABI, signer);
          const tx = await usdc.faucet(parseUsdc(amount));
          await tx.wait();
          await refreshBalances();
          return tx.hash as string;
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Faucet transaction failed.";
          setError(msg);
          return null;
        }
      }

      // Demo fallback
      setUsdcBalance((prev) => Number((prev + amount).toFixed(2)));
      return `0x${Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join("")}`;
    },
    [address, isDemoMode, getSigner, refreshBalances]
  );

  const adjustDemoUsdc = useCallback((delta: number) => {
    setUsdcBalance((prev) => Math.max(0, Number((prev + delta).toFixed(2))));
  }, []);

  return (
    <WalletContext.Provider
      value={{
        address,
        chainId,
        networkName,
        isTestnet,
        isConnected,
        isConnecting,
        isDemoMode,
        usdcBalance,
        ethBalance,
        hasMetaMask,
        error,
        connect,
        connectDemo,
        disconnect,
        switchToTestnet,
        mintFaucet,
        refreshBalances,
        getSigner,
        adjustDemoUsdc,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error("useWallet must be used inside WalletProvider");
  }
  return ctx;
}
