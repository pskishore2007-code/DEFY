// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title CampusCredReputation
 * @notice Tracks borrower reputation scores, repayment history, borrowing limits, and default restrictions.
 */
contract CampusCredReputation is AccessControl, Pausable {
    bytes32 public constant UPDATER_ROLE = keccak256("UPDATER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    uint256 public constant INITIAL_SCORE = 500;
    uint256 public constant MIN_SCORE = 0;
    uint256 public constant MAX_SCORE = 1000;

    uint256 public constant INITIAL_BORROWING_LIMIT = 500 * 10 ** 6; // 500 USDC (6 decimals)
    uint256 public constant LIMIT_INCREMENT = 100 * 10 ** 6; // +100 USDC per on-time repayment
    uint256 public constant MAX_BORROWING_LIMIT = 2_000 * 10 ** 6; // 2,000 USDC cap

    uint256 public constant ON_TIME_BONUS = 50;
    uint256 public constant LATE_PENALTY = 25;
    uint256 public constant DEFAULT_PENALTY = 150;

    struct ReputationProfile {
        uint256 score;
        uint256 successfulRepayments;
        uint256 lateRepayments;
        uint256 defaultedLoans;
        uint256 borrowingLimit;
        bool restricted;
        bool initialized;
    }

    mapping(address => ReputationProfile) private profiles;
    mapping(uint256 => bool) public processedLoans;

    event ReputationUpdated(address indexed borrower, int256 change, uint256 newScore);
    event BorrowingLimitUpdated(address indexed borrower, uint256 newLimit);
    event BorrowerRestrictionUpdated(address indexed borrower, bool restricted);

    constructor(address admin) {
        require(admin != address(0), "Reputation: zero admin");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
    }

    function _ensureInitialized(address borrower) internal returns (ReputationProfile storage profile) {
        profile = profiles[borrower];
        if (!profile.initialized) {
            profile.score = INITIAL_SCORE;
            profile.borrowingLimit = INITIAL_BORROWING_LIMIT;
            profile.initialized = true;
        }
    }

    /**
     * @notice Records an on-time repayment, increasing score and borrowing limit.
     */
    function recordSuccessfulRepayment(
        address borrower,
        uint256 loanId
    ) external onlyRole(UPDATER_ROLE) whenNotPaused {
        require(borrower != address(0), "Reputation: zero borrower");
        require(!processedLoans[loanId], "Reputation: loan already processed");

        processedLoans[loanId] = true;
        ReputationProfile storage profile = _ensureInitialized(borrower);

        profile.successfulRepayments += 1;

        uint256 oldScore = profile.score;
        uint256 newScore = oldScore + ON_TIME_BONUS;
        if (newScore > MAX_SCORE) {
            newScore = MAX_SCORE;
        }
        profile.score = newScore;

        if (!profile.restricted) {
            uint256 newLimit = profile.borrowingLimit + LIMIT_INCREMENT;
            if (newLimit > MAX_BORROWING_LIMIT) {
                newLimit = MAX_BORROWING_LIMIT;
            }
            if (newLimit != profile.borrowingLimit) {
                profile.borrowingLimit = newLimit;
                emit BorrowingLimitUpdated(borrower, newLimit);
            }
        }

        emit ReputationUpdated(borrower, int256(newScore) - int256(oldScore), newScore);
    }

    /**
     * @notice Records a late repayment (within grace period), applying a modest score penalty.
     */
    function recordLateRepayment(
        address borrower,
        uint256 loanId
    ) external onlyRole(UPDATER_ROLE) whenNotPaused {
        require(borrower != address(0), "Reputation: zero borrower");
        require(!processedLoans[loanId], "Reputation: loan already processed");

        processedLoans[loanId] = true;
        ReputationProfile storage profile = _ensureInitialized(borrower);

        profile.lateRepayments += 1;

        uint256 oldScore = profile.score;
        uint256 newScore = oldScore > LATE_PENALTY ? oldScore - LATE_PENALTY : MIN_SCORE;
        profile.score = newScore;

        emit ReputationUpdated(borrower, int256(newScore) - int256(oldScore), newScore);
    }

    /**
     * @notice Records a loan default, penalizing score and restricting future borrowing.
     */
    function recordDefault(
        address borrower,
        uint256 loanId
    ) external onlyRole(UPDATER_ROLE) whenNotPaused {
        require(borrower != address(0), "Reputation: zero borrower");
        require(!processedLoans[loanId], "Reputation: loan already processed");

        processedLoans[loanId] = true;
        ReputationProfile storage profile = _ensureInitialized(borrower);

        profile.defaultedLoans += 1;
        profile.restricted = true;
        profile.borrowingLimit = 0;

        uint256 oldScore = profile.score;
        uint256 newScore = oldScore > DEFAULT_PENALTY ? oldScore - DEFAULT_PENALTY : MIN_SCORE;
        profile.score = newScore;

        emit ReputationUpdated(borrower, int256(newScore) - int256(oldScore), newScore);
        emit BorrowingLimitUpdated(borrower, 0);
        emit BorrowerRestrictionUpdated(borrower, true);
    }

    /**
     * @notice Allows governance/admin to lift a borrower restriction after resolution.
     */
    function clearRestriction(
        address borrower,
        uint256 newLimit
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(borrower != address(0), "Reputation: zero borrower");
        require(newLimit <= MAX_BORROWING_LIMIT, "Reputation: exceeds max limit");

        ReputationProfile storage profile = _ensureInitialized(borrower);
        profile.restricted = false;
        profile.borrowingLimit = newLimit;

        emit BorrowerRestrictionUpdated(borrower, false);
        emit BorrowingLimitUpdated(borrower, newLimit);
    }

    function getBorrowingLimit(address borrower) external view returns (uint256) {
        ReputationProfile storage profile = profiles[borrower];
        if (!profile.initialized) {
            return INITIAL_BORROWING_LIMIT;
        }
        if (profile.restricted) {
            return 0;
        }
        return profile.borrowingLimit;
    }

    function isBorrowerRestricted(address borrower) external view returns (bool) {
        return profiles[borrower].restricted;
    }

    function getReputation(
        address borrower
    )
        external
        view
        returns (
            uint256 score,
            uint256 successfulRepayments,
            uint256 lateRepayments,
            uint256 defaultedLoans,
            uint256 borrowingLimit,
            bool restricted
        )
    {
        ReputationProfile storage profile = profiles[borrower];
        if (!profile.initialized) {
            return (INITIAL_SCORE, 0, 0, 0, INITIAL_BORROWING_LIMIT, false);
        }
        return (
            profile.score,
            profile.successfulRepayments,
            profile.lateRepayments,
            profile.defaultedLoans,
            profile.restricted ? 0 : profile.borrowingLimit,
            profile.restricted
        );
    }

    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }
}
