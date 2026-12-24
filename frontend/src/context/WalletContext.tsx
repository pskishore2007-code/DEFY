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
  isMetaMask?: boolean;
  providers?: Eip1193Provider[];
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
  expectedChainId: number;
  expectedNetworkName: string;
  networkName: string;
  isTestnet: boolean;
  isWrongNetwork: boolean;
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

function getMetaMaskProvider(): Eip1193Provider | null {
  if (typeof window === "undefined" || !window.ethereum) return null;
  const eth = window.ethereum;
  if (Array.isArray(eth.providers) && eth.providers.length > 0) {
    const mm = eth.providers.find((p) => p.isMetaMask);
    return mm ?? eth.providers[0];
  }
  return eth;
}

function getExpectedNetworkLabel(targetChainId: number): string {
  return SUPPORTED_TESTNETS[targetChainId]?.name ?? `Chain ID ${targetChainId}`;
}

function formatWrongNetworkMessage(currentChainId: number, expectedChainId: number): string {
  const currentName = SUPPORTED_TESTNETS[currentChainId]?.name ?? `Chain ID ${currentChainId}`;
  const expectedName = getExpectedNetworkLabel(expectedChainId);
  return `Wrong network: MetaMask is connected to ${currentName} (Chain ID ${currentChainId}), but CampusCred expects ${expectedName} (Chain ID ${expectedChainId}). Switch networks to continue.`;
}

function parseMetaMaskConnectError(err: unknown): string {
  const e = err as { code?: number | string; message?: string; info?: { error?: { code?: number } } };
  const code = e?.code ?? e?.info?.error?.code;

  if (code === 4001 || code === "ACTION_REJECTED") {
    return "Connection rejected in MetaMask. Click Connect MetaMask and approve the account request.";
  }
  if (code === -32002) {
    return "MetaMask is locked or already has a pending connection prompt. Open the MetaMask extension to unlock and approve.";
  }
  const msg = e?.message || "";
  if (/locked|unlock/i.test(msg)) {
    return "MetaMask appears to be locked. Unlock the MetaMask extension and click Connect MetaMask again.";
  }
  return msg || "Failed to connect to MetaMask.";
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [usdcBalance, setUsdcBalance] = useState<number>(0);
  const [ethBalance, setEthBalance] = useState<string>("0.0000");
  const [hasMetaMask, setHasMetaMask] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const expectedChainId = DEFAULT_CHAIN_ID;
  const expectedNetworkName = getExpectedNetworkLabel(expectedChainId);
  const isConnected = Boolean(address);
  const networkInfo = chainId ? SUPPORTED_TESTNETS[chainId] : undefined;
  const isTestnet = Boolean(networkInfo);
  const isWrongNetwork = isConnected && !isDemoMode && chainId !== null && chainId !== expectedChainId;
  const networkName = networkInfo
    ? `${networkInfo.shortName} (${networkInfo.chainId})`
    : chainId
      ? `Chain ${chainId}`
      : isDemoMode
        ? `${SUPPORTED_TESTNETS[expectedChainId]?.shortName ?? "Testnet"} (Demo)`
        : "Not Connected";

  const refreshBalances = useCallback(async () => {
    if (!address || isDemoMode) return;
    const eth = getMetaMaskProvider();
    if (!eth) return;

    try {
      const provider = new ethers.BrowserProvider(eth);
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
    const eth = getMetaMaskProvider();
    setHasMetaMask(Boolean(eth && (eth.isMetaMask !== false)));
    if (!eth) return;

    const handleAccountsChanged = (accounts: unknown) => {
      const list = Array.isArray(accounts) ? (accounts as string[]) : [];
      if (list.length === 0) {
        setAddress(null);
        setChainId(null);
        setIsDemoMode(false);
        setUsdcBalance(0);
        setEthBalance("0.0000");
        setError("MetaMask was locked or disconnected. Click Connect MetaMask to reconnect.");
      } else {
        setAddress(ethers.getAddress(list[0]));
        setIsDemoMode(false);
        setError(null);
      }
    };

    const handleChainChanged = (hexChainId: unknown) => {
      if (typeof hexChainId === "string") {
        const nextChainId = parseInt(hexChainId, 16);
        setChainId(nextChainId);
        if (nextChainId !== expectedChainId) {
          setError(formatWrongNetworkMessage(nextChainId, expectedChainId));
        } else {
          setError(null);
        }
      }
    };

    eth.on?.("accountsChanged", handleAccountsChanged);
    eth.on?.("chainChanged", handleChainChanged);

    return () => {
      eth.removeListener?.("accountsChanged", handleAccountsChanged);
      eth.removeListener?.("chainChanged", handleChainChanged);
    };
  }, [expectedChainId]);

  useEffect(() => {
    if (address && !isDemoMode) {
      refreshBalances();
    }
  }, [address, chainId, isDemoMode, refreshBalances]);

  const connect = useCallback(async () => {
    setError(null);
    const eth = getMetaMaskProvider();

    if (!eth) {
      setHasMetaMask(false);
      setError(
        "MetaMask is not installed or not detected in this browser. Install the MetaMask extension to connect your wallet, or click Use Demo Wallet."
      );
      return;
    }

    setHasMetaMask(true);
    setIsConnecting(true);
    try {
      const accounts = (await eth.request({ method: "eth_requestAccounts" })) as string[];
      if (!accounts || accounts.length === 0) {
        setError("MetaMask is locked or no account was selected. Unlock MetaMask and try again.");
        return;
      }

      const hexChainId = (await eth.request({ method: "eth_chainId" })) as string;
      const connectedChainId = parseInt(hexChainId, 16);
      const checksumAddress = ethers.getAddress(accounts[0]);

      setAddress(checksumAddress);
      setChainId(connectedChainId);
      setIsDemoMode(false);
      if (!isDeployedAddress(CONTRACT_ADDRESSES.mockUsdc)) setUsdcBalance(0);

      if (connectedChainId !== expectedChainId) {
        setError(formatWrongNetworkMessage(connectedChainId, expectedChainId));
      }
    } catch (err) {
      setError(parseMetaMaskConnectError(err));
    } finally {
      setIsConnecting(false);
    }
  }, [expectedChainId]);

  const connectDemo = useCallback(() => {
    setError(null);
    setAddress(DEMO_WALLET_ADDRESS);
    setChainId(expectedChainId);
    setIsDemoMode(true);
    setUsdcBalance(1250);
    setEthBalance("0.4200");
  }, [expectedChainId]);

  const disconnect = useCallback(() => {
    setAddress(null);
    setChainId(null);
    setIsDemoMode(false);
    setUsdcBalance(0);
    setEthBalance("0.0000");
    setError(null);
  }, []);

  const switchToTestnet = useCallback(
    async (targetChainId = expectedChainId) => {
      const net = SUPPORTED_TESTNETS[targetChainId];
      if (!net) return;
      const eth = getMetaMaskProvider();
      if (isDemoMode || !eth) {
        setChainId(targetChainId);
        return;
      }

      setError(null);
      try {
        await eth.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: net.chainIdHex }],
        });
        setChainId(targetChainId);
      } catch (err: unknown) {
        const code = (err as { code?: number })?.code;
        if (code === 4902) {
          try {
            await eth.request({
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
          } catch (addErr) {
            setError(parseMetaMaskConnectError(addErr));
          }
        } else {
          setError(parseMetaMaskConnectError(err));
        }
      }
    },
    [isDemoMode, expectedChainId]
  );

  const getSigner = useCallback(async (): Promise<ethers.Signer | null> => {
    const eth = getMetaMaskProvider();
    if (isDemoMode || !eth) {
      return null;
    }
    const provider = new ethers.BrowserProvider(eth);
    return provider.getSigner();
  }, [isDemoMode]);

  const mintFaucet = useCallback(
    async (amount = 1000): Promise<string | null> => {
      setError(null);
      if (!address) {
        setError("Connect a wallet first to mint testnet MockUSDC.");
        return null;
      }

      const eth = getMetaMaskProvider();
      if (!isDemoMode && eth && isDeployedAddress(CONTRACT_ADDRESSES.mockUsdc)) {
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
        expectedChainId,
        expectedNetworkName,
        networkName,
        isTestnet,
        isWrongNetwork,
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
