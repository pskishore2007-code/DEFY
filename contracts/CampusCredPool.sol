// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title CampusCredPool
 * @notice Manages lender/sponsor USDC deposits, available/locked liquidity, and loan disbursements/repayments.
 */
contract CampusCredPool is AccessControl, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    bytes32 public constant LOAN_CONTRACT_ROLE = keccak256("LOAN_CONTRACT_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    IERC20 public immutable usdc;

    uint256 public totalSupplied;
    uint256 public totalLocked;
    uint256 public totalInterestEarned;

    mapping(address => uint256) public lenderBalances;

    event LiquidityDeposited(address indexed lender, uint256 amount);
    event LiquidityWithdrawn(address indexed lender, uint256 amount);
    event FundsDisbursedToLoan(uint256 indexed loanId, address indexed loanContract, uint256 amount);
    event RepaymentReceived(uint256 indexed loanId, uint256 principalAmount, uint256 interestAmount);

    constructor(address usdcAddress, address admin) {
        require(usdcAddress != address(0), "Pool: zero USDC");
        require(admin != address(0), "Pool: zero admin");

        usdc = IERC20(usdcAddress);
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
    }

    /**
     * @notice Deposits MockUSDC into the lending pool.
     */
    function deposit(uint256 amount) external nonReentrant whenNotPaused {
        require(amount > 0, "Pool: amount must be > 0");

        usdc.safeTransferFrom(msg.sender, address(this), amount);
        lenderBalances[msg.sender] += amount;
        totalSupplied += amount;

        emit LiquidityDeposited(msg.sender, amount);
    }

    /**
     * @notice Withdraws available (unlocked) liquidity for the calling lender.
     */
    function withdraw(uint256 amount) external nonReentrant whenNotPaused {
        require(amount > 0, "Pool: amount must be > 0");
        require(lenderBalances[msg.sender] >= amount, "Pool: exceeds lender balance");
        require(availableLiquidity() >= amount, "Pool: insufficient unlocked liquidity");

        lenderBalances[msg.sender] -= amount;
        totalSupplied -= amount;
        usdc.safeTransfer(msg.sender, amount);

        emit LiquidityWithdrawn(msg.sender, amount);
    }

    /**
     * @notice Transfers approved loan principal to the CampusCredLoan contract.
     */
    function disburseToLoan(
        uint256 loanId,
        uint256 amount
    ) external onlyRole(LOAN_CONTRACT_ROLE) nonReentrant whenNotPaused {
        require(amount > 0, "Pool: amount must be > 0");
        require(availableLiquidity() >= amount, "Pool: insufficient liquidity");

        totalLocked += amount;
        usdc.safeTransfer(msg.sender, amount);

        emit FundsDisbursedToLoan(loanId, msg.sender, amount);
    }

    /**
     * @notice Receives repaid principal and interest from CampusCredLoan.
     */
    function receiveRepayment(
        uint256 loanId,
        uint256 principalAmount,
        uint256 interestAmount
    ) external onlyRole(LOAN_CONTRACT_ROLE) nonReentrant whenNotPaused {
        uint256 totalAmount = principalAmount + interestAmount;
        require(totalAmount > 0, "Pool: amount must be > 0");
        require(principalAmount <= totalLocked, "Pool: principal exceeds locked");

        usdc.safeTransferFrom(msg.sender, address(this), totalAmount);

        totalLocked -= principalAmount;

        totalInterestEarned += interestAmount;
        totalSupplied += interestAmount;

        emit RepaymentReceived(loanId, principalAmount, interestAmount);
    }

    /**
     * @notice Returns liquid USDC currently held in the pool (not locked in active loans).
     */
    function availableLiquidity() public view returns (uint256) {
        return usdc.balanceOf(address(this));
    }

    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }
}
