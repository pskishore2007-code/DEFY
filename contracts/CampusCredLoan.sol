// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

import {CampusCredPool} from "./CampusCredPool.sol";
import {CampusCredReputation} from "./CampusCredReputation.sol";
import {CampusCredTreasury} from "./CampusCredTreasury.sol";

/**
 * @title CampusCredLoan
 * @notice Manages the full student micro-loan lifecycle: verification, request, approval,
 *         disbursement, repayment, overdue/default tracking, and reputation/treasury integration.
 */
contract CampusCredLoan is AccessControl, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");
    bytes32 public constant APPROVER_ROLE = keccak256("APPROVER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    uint256 public constant INITIAL_LOAN_LIMIT = 500 * 10 ** 6; // 500 USDC
    uint256 public constant MAX_LOAN_LIMIT = 2_000 * 10 ** 6; // 2,000 USDC
    uint256 public constant LOAN_DURATION = 30 days;
    uint256 public constant GRACE_PERIOD = 7 days;

    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant MAX_INTEREST_BPS = 2_000; // 20% hard cap
    uint256 public constant MAX_FEE_BPS = 500; // 5% hard cap

    enum LoanStatus {
        NONE,
        REQUESTED,
        VERIFIED,
        APPROVED,
        DISBURSED,
        ACTIVE,
        OVERDUE,
        COMPLETED,
        DEFAULTED
    }

    struct Loan {
        uint256 id;
        address borrower;
        uint256 principal;
        uint256 interestAmount;
        uint256 feeAmount;
        uint256 totalRepaid;
        uint256 startTime;
        uint256 dueDate;
        uint256 graceEndDate;
        LoanStatus status;
    }

    IERC20 public immutable usdc;
    CampusCredPool public immutable pool;
    CampusCredReputation public immutable reputation;
    CampusCredTreasury public immutable treasury;

    uint256 public interestBps = 500; // 5.00%
    uint256 public protocolFeeBps = 100; // 1.00%
    uint256 public nextLoanId = 1;

    mapping(address => bool) public verifiedStudents;
    mapping(address => bytes32) public verificationHashes;
    mapping(address => uint256) public activeLoanId;
    mapping(uint256 => Loan) private loans;

    // Required events from CampusCred-Architecture.md
    event StudentVerified(address indexed student, bytes32 verificationHash);
    event LoanRequested(uint256 indexed loanId, address indexed borrower, uint256 amount);
    event LoanApproved(uint256 indexed loanId, uint256 approvedAmount);
    event LoanDisbursed(uint256 indexed loanId, address indexed borrower, uint256 amount);
    event RepaymentMade(uint256 indexed loanId, address indexed borrower, uint256 amount);
    event LoanCompleted(uint256 indexed loanId, address indexed borrower);
    event LoanDefaulted(uint256 indexed loanId, address indexed borrower);

    event LoanVerified(uint256 indexed loanId, address indexed borrower);
    event LoanOverdue(uint256 indexed loanId, address indexed borrower);
    event RatesUpdated(uint256 interestBps, uint256 protocolFeeBps);

    constructor(
        address usdcAddress,
        address poolAddress,
        address reputationAddress,
        address treasuryAddress,
        address admin
    ) {
        require(usdcAddress != address(0), "Loan: zero USDC");
        require(poolAddress != address(0), "Loan: zero pool");
        require(reputationAddress != address(0), "Loan: zero reputation");
        require(treasuryAddress != address(0), "Loan: zero treasury");
        require(admin != address(0), "Loan: zero admin");

        usdc = IERC20(usdcAddress);
        pool = CampusCredPool(poolAddress);
        reputation = CampusCredReputation(reputationAddress);
        treasury = CampusCredTreasury(treasuryAddress);

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(VERIFIER_ROLE, admin);
        _grantRole(APPROVER_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
    }

    /**
     * @notice Records off-chain student verification hash on-chain without storing PII.
     */
    function verifyStudent(
        address student,
        bytes32 verificationHash
    ) external onlyRole(VERIFIER_ROLE) whenNotPaused {
        require(student != address(0), "Loan: zero student");
        require(verificationHash != bytes32(0), "Loan: empty verification hash");

        verifiedStudents[student] = true;
        verificationHashes[student] = verificationHash;

        emit StudentVerified(student, verificationHash);
    }

    /**
     * @notice Submits a loan request for a verified student within their borrowing limit.
     */
    function requestLoan(uint256 amount) external nonReentrant whenNotPaused returns (uint256 loanId) {
        require(verifiedStudents[msg.sender], "Loan: student not verified");
        require(!reputation.isBorrowerRestricted(msg.sender), "Loan: borrower restricted");
        require(activeLoanId[msg.sender] == 0, "Loan: active loan exists");
        require(amount > 0, "Loan: amount must be > 0");

        uint256 allowedLimit = getBorrowerMaxLimit(msg.sender);
        require(amount <= allowedLimit, "Loan: exceeds borrowing limit");

        loanId = nextLoanId++;
        uint256 interest = (amount * interestBps) / BPS_DENOMINATOR;
        uint256 fee = (amount * protocolFeeBps) / BPS_DENOMINATOR;

        loans[loanId] = Loan({
            id: loanId,
            borrower: msg.sender,
            principal: amount,
            interestAmount: interest,
            feeAmount: fee,
            totalRepaid: 0,
            startTime: 0,
            dueDate: 0,
            graceEndDate: 0,
            status: LoanStatus.REQUESTED
        });

        activeLoanId[msg.sender] = loanId;

        emit LoanRequested(loanId, msg.sender, amount);
    }

    /**
     * @notice Marks a requested loan as VERIFIED after off-chain eligibility checks.
     */
    function verifyLoan(uint256 loanId) external onlyRole(VERIFIER_ROLE) whenNotPaused {
        Loan storage loan = loans[loanId];
        require(loan.status == LoanStatus.REQUESTED, "Loan: not requested");
        require(verifiedStudents[loan.borrower], "Loan: student not verified");
        require(!reputation.isBorrowerRestricted(loan.borrower), "Loan: borrower restricted");

        loan.status = LoanStatus.VERIFIED;
        emit LoanVerified(loanId, loan.borrower);
    }

    /**
     * @notice Approves a verified loan if limit and pool liquidity checks pass.
     */
    function approveLoan(uint256 loanId) external onlyRole(APPROVER_ROLE) whenNotPaused {
        Loan storage loan = loans[loanId];
        require(loan.status == LoanStatus.VERIFIED, "Loan: not verified");
        require(loan.principal <= getBorrowerMaxLimit(loan.borrower), "Loan: exceeds limit");
        require(pool.availableLiquidity() >= loan.principal, "Loan: insufficient pool liquidity");

        loan.status = LoanStatus.APPROVED;
        emit LoanApproved(loanId, loan.principal);
    }

    /**
     * @notice Disburses an approved loan from the pool to the borrower and starts the 30-day term.
     */
    function disburseLoan(uint256 loanId) external onlyRole(APPROVER_ROLE) nonReentrant whenNotPaused {
        Loan storage loan = loans[loanId];
        require(loan.status == LoanStatus.APPROVED, "Loan: not approved");

        loan.status = LoanStatus.DISBURSED;
        loan.startTime = block.timestamp;
        loan.dueDate = block.timestamp + LOAN_DURATION;
        loan.graceEndDate = block.timestamp + LOAN_DURATION + GRACE_PERIOD;
        loan.status = LoanStatus.ACTIVE;

        pool.disburseToLoan(loanId, loan.principal);
        usdc.safeTransfer(loan.borrower, loan.principal);

        emit LoanDisbursed(loanId, loan.borrower, loan.principal);
    }

    /**
     * @notice Accepts partial or full repayment for an active or overdue loan.
     */
    function repayLoan(uint256 loanId, uint256 amount) external nonReentrant whenNotPaused {
        Loan storage loan = loans[loanId];
        require(
            loan.status == LoanStatus.ACTIVE || loan.status == LoanStatus.OVERDUE,
            "Loan: not repayable"
        );
        require(amount > 0, "Loan: amount must be > 0");

        uint256 totalOwed = loan.principal + loan.interestAmount + loan.feeAmount;
        require(loan.totalRepaid < totalOwed, "Loan: already repaid");

        uint256 remaining = totalOwed - loan.totalRepaid;
        require(amount <= remaining, "Loan: exceeds outstanding balance");
        uint256 payAmount = amount;

        usdc.safeTransferFrom(msg.sender, address(this), payAmount);
        loan.totalRepaid += payAmount;

        emit RepaymentMade(loanId, loan.borrower, payAmount);

        if (loan.totalRepaid == totalOwed) {
            loan.status = LoanStatus.COMPLETED;
            activeLoanId[loan.borrower] = 0;

            uint256 poolAmount = loan.principal + loan.interestAmount;
            usdc.forceApprove(address(pool), poolAmount);
            pool.receiveRepayment(loanId, loan.principal, loan.interestAmount);

            if (loan.feeAmount > 0) {
                usdc.forceApprove(address(treasury), loan.feeAmount);
                treasury.depositFee(loan.feeAmount);
            }

            if (block.timestamp <= loan.dueDate) {
                reputation.recordSuccessfulRepayment(loan.borrower, loanId);
            } else {
                reputation.recordLateRepayment(loan.borrower, loanId);
            }

            emit LoanCompleted(loanId, loan.borrower);
        }
    }

    /**
     * @notice Marks an active loan as OVERDUE once the 30-day due date has passed.
     */
    function markOverdue(uint256 loanId) external whenNotPaused {
        Loan storage loan = loans[loanId];
        require(loan.status == LoanStatus.ACTIVE, "Loan: not active");
        require(block.timestamp > loan.dueDate, "Loan: due date not passed");

        loan.status = LoanStatus.OVERDUE;
        emit LoanOverdue(loanId, loan.borrower);
    }

    /**
     * @notice Marks a loan as DEFAULTED after the 7-day grace period expires and restricts future borrowing.
     */
    function markDefaulted(uint256 loanId) external whenNotPaused {
        Loan storage loan = loans[loanId];
        require(
            loan.status == LoanStatus.ACTIVE || loan.status == LoanStatus.OVERDUE,
            "Loan: not active or overdue"
        );
        require(block.timestamp > loan.graceEndDate, "Loan: grace period not expired");

        loan.status = LoanStatus.DEFAULTED;
        activeLoanId[loan.borrower] = 0;

        reputation.recordDefault(loan.borrower, loanId);

        emit LoanDefaulted(loanId, loan.borrower);
    }

    /**
     * @notice Updates demo interest and protocol fee rates within hard-coded safety caps.
     */
    function setRates(
        uint256 newInterestBps,
        uint256 newFeeBps
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(newInterestBps <= MAX_INTEREST_BPS, "Loan: interest exceeds cap");
        require(newFeeBps <= MAX_FEE_BPS, "Loan: fee exceeds cap");

        interestBps = newInterestBps;
        protocolFeeBps = newFeeBps;
        emit RatesUpdated(newInterestBps, newFeeBps);
    }

    function getBorrowerMaxLimit(address borrower) public view returns (uint256) {
        uint256 repLimit = reputation.getBorrowingLimit(borrower);
        return repLimit > MAX_LOAN_LIMIT ? MAX_LOAN_LIMIT : repLimit;
    }

    function getLoan(uint256 loanId) external view returns (Loan memory) {
        return loans[loanId];
    }

    function getOutstandingBalance(uint256 loanId) external view returns (uint256) {
        Loan storage loan = loans[loanId];
        if (loan.status == LoanStatus.NONE || loan.status == LoanStatus.COMPLETED) {
            return 0;
        }
        uint256 totalOwed = loan.principal + loan.interestAmount + loan.feeAmount;
        return totalOwed > loan.totalRepaid ? totalOwed - loan.totalRepaid : 0;
    }

    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }
}
