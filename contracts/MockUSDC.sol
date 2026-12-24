// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MockUSDC
 * @notice Testnet-only ERC-20 stablecoin with 6 decimals and a public faucet for CampusCred demos.
 */
contract MockUSDC is ERC20, Ownable {
    uint8 private constant DECIMALS = 6;
    uint256 public constant MAX_FAUCET_AMOUNT = 100_000 * 10 ** DECIMALS;

    event FaucetMinted(address indexed recipient, uint256 amount);

    constructor(address initialOwner) ERC20("Mock USD Coin", "mUSDC") Ownable(initialOwner) {}

    function decimals() public pure override returns (uint8) {
        return DECIMALS;
    }

    /**
     * @notice Public testnet faucet to mint MockUSDC for demo lenders and borrowers.
     * @param amount Amount in base units (6 decimals).
     */
    function faucet(uint256 amount) external {
        require(amount > 0, "MockUSDC: amount must be > 0");
        require(amount <= MAX_FAUCET_AMOUNT, "MockUSDC: exceeds faucet cap");
        _mint(msg.sender, amount);
        emit FaucetMinted(msg.sender, amount);
    }

    /**
     * @notice Owner-only mint for test setup or seeding liquidity.
     */
    function mint(address to, uint256 amount) external onlyOwner {
        require(to != address(0), "MockUSDC: zero address");
        require(amount > 0, "MockUSDC: amount must be > 0");
        _mint(to, amount);
    }
}
