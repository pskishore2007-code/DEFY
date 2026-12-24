// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title CampusCredTreasury
 * @notice Receives protocol fees and sponsor subsidies with role-restricted withdrawals.
 */
contract CampusCredTreasury is AccessControl, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    bytes32 public constant TREASURER_ROLE = keccak256("TREASURER_ROLE");
    bytes32 public constant FEE_COLLECTOR_ROLE = keccak256("FEE_COLLECTOR_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    IERC20 public immutable usdc;

    uint256 public totalFeesCollected;
    uint256 public totalSubsidiesReceived;
    uint256 public totalWithdrawn;

    event FeeReceived(address indexed from, uint256 amount);
    event SubsidyDeposited(address indexed sponsor, uint256 amount);
    event TreasuryWithdrawn(address indexed recipient, uint256 amount);

    constructor(address usdcAddress, address admin) {
        require(usdcAddress != address(0), "Treasury: zero USDC");
        require(admin != address(0), "Treasury: zero admin");

        usdc = IERC20(usdcAddress);
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(TREASURER_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
    }

    /**
     * @notice Collects protocol service fees from CampusCredLoan.
     */
    function depositFee(
        uint256 amount
    ) external onlyRole(FEE_COLLECTOR_ROLE) nonReentrant whenNotPaused {
        require(amount > 0, "Treasury: amount must be > 0");
        usdc.safeTransferFrom(msg.sender, address(this), amount);
        totalFeesCollected += amount;
        emit FeeReceived(msg.sender, amount);
    }

    /**
     * @notice Allows sponsors to deposit subsidies for interest/fee protection.
     */
    function depositSubsidy(uint256 amount) external nonReentrant whenNotPaused {
        require(amount > 0, "Treasury: amount must be > 0");
        usdc.safeTransferFrom(msg.sender, address(this), amount);
        totalSubsidiesReceived += amount;
        emit SubsidyDeposited(msg.sender, amount);
    }

    /**
     * @notice Role-restricted withdrawal of treasury funds.
     */
    function withdraw(
        address recipient,
        uint256 amount
    ) external onlyRole(TREASURER_ROLE) nonReentrant whenNotPaused {
        require(recipient != address(0), "Treasury: zero recipient");
        require(amount > 0, "Treasury: amount must be > 0");
        require(amount <= usdc.balanceOf(address(this)), "Treasury: insufficient balance");

        totalWithdrawn += amount;
        usdc.safeTransfer(recipient, amount);
        emit TreasuryWithdrawn(recipient, amount);
    }

    function getBalance() external view returns (uint256) {
        return usdc.balanceOf(address(this));
    }

    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }
}
