import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";
import type {
  MockUSDC,
  CampusCredReputation,
  CampusCredTreasury,
  CampusCredPool,
  CampusCredLoan,
} from "../typechain-types";

const USDC = (amount: number) => BigInt(amount) * 10n ** 6n;

describe("CampusCred Protocol", function () {
  async function deployFixture() {
    const [admin, lender, student1, student2, unauthorized] = await ethers.getSigners();

    const MockUSDCFactory = await ethers.getContractFactory("MockUSDC");
    const usdc = (await MockUSDCFactory.deploy(admin.address)) as unknown as MockUSDC;

    const ReputationFactory = await ethers.getContractFactory("CampusCredReputation");
    const reputation = (await ReputationFactory.deploy(
      admin.address
    )) as unknown as CampusCredReputation;

    const TreasuryFactory = await ethers.getContractFactory("CampusCredTreasury");
    const treasury = (await TreasuryFactory.deploy(
      await usdc.getAddress(),
      admin.address
    )) as unknown as CampusCredTreasury;

    const PoolFactory = await ethers.getContractFactory("CampusCredPool");
    const pool = (await PoolFactory.deploy(
      await usdc.getAddress(),
      admin.address
    )) as unknown as CampusCredPool;

    const LoanFactory = await ethers.getContractFactory("CampusCredLoan");
    const loan = (await LoanFactory.deploy(
      await usdc.getAddress(),
      await pool.getAddress(),
      await reputation.getAddress(),
      await treasury.getAddress(),
      admin.address
    )) as unknown as CampusCredLoan;

    // Grant cross-contract roles
    await reputation.grantRole(await reputation.UPDATER_ROLE(), await loan.getAddress());
    await pool.grantRole(await pool.LOAN_CONTRACT_ROLE(), await loan.getAddress());
    await treasury.grantRole(await treasury.FEE_COLLECTOR_ROLE(), await loan.getAddress());

    // Mint MockUSDC via faucet for lender and students
    await usdc.connect(lender).faucet(USDC(5000));
    await usdc.connect(student1).faucet(USDC(500));
    await usdc.connect(student2).faucet(USDC(500));

    return { admin, lender, student1, student2, unauthorized, usdc, reputation, treasury, pool, loan };
  }

  describe("MockUSDC & Pool Deposit/Withdraw", function () {
    it("uses 6 decimals and allows faucet minting", async function () {
      const { usdc, lender } = await deployFixture();
      expect(await usdc.decimals()).to.equal(6);
      expect(await usdc.balanceOf(lender.address)).to.equal(USDC(5000));
    });

    it("allows lender deposit and withdrawal of unlocked liquidity", async function () {
      const { usdc, pool, lender } = await deployFixture();

      await usdc.connect(lender).approve(await pool.getAddress(), USDC(2000));
      await expect(pool.connect(lender).deposit(USDC(2000)))
        .to.emit(pool, "LiquidityDeposited")
        .withArgs(lender.address, USDC(2000));

      expect(await pool.availableLiquidity()).to.equal(USDC(2000));
      expect(await pool.lenderBalances(lender.address)).to.equal(USDC(2000));

      await expect(pool.connect(lender).withdraw(USDC(500)))
        .to.emit(pool, "LiquidityWithdrawn")
        .withArgs(lender.address, USDC(500));

      expect(await pool.availableLiquidity()).to.equal(USDC(1500));
      expect(await pool.lenderBalances(lender.address)).to.equal(USDC(1500));
    });

    it("prevents withdrawing locked liquidity", async function () {
      const { usdc, pool, loan, admin, lender, student1 } = await deployFixture();

      await usdc.connect(lender).approve(await pool.getAddress(), USDC(600));
      await pool.connect(lender).deposit(USDC(600));

      const verificationHash = ethers.keccak256(ethers.toUtf8Bytes("student1-edu"));
      await loan.connect(admin).verifyStudent(student1.address, verificationHash);
      await loan.connect(student1).requestLoan(USDC(500));
      await loan.connect(admin).verifyLoan(1);
      await loan.connect(admin).approveLoan(1);
      await loan.connect(admin).disburseLoan(1);

      expect(await pool.totalLocked()).to.equal(USDC(500));
      expect(await pool.availableLiquidity()).to.equal(USDC(100));

      await expect(pool.connect(lender).withdraw(USDC(200))).to.be.revertedWith(
        "Pool: insufficient unlocked liquidity"
      );

      // Withdrawing the unlocked 100 USDC succeeds
      await pool.connect(lender).withdraw(USDC(100));
      expect(await pool.availableLiquidity()).to.equal(0);
    });
  });

  describe("Loan Request, Approval & Disbursement", function () {
    it("enforces student verification, 500 USDC initial limit, and one active loan per borrower", async function () {
      const { usdc, pool, loan, admin, lender, student1 } = await deployFixture();

      await usdc.connect(lender).approve(await pool.getAddress(), USDC(2000));
      await pool.connect(lender).deposit(USDC(2000));

      // Unverified student cannot request
      await expect(loan.connect(student1).requestLoan(USDC(500))).to.be.revertedWith(
        "Loan: student not verified"
      );

      const verificationHash = ethers.keccak256(ethers.toUtf8Bytes("student1-verified"));
      await expect(loan.connect(admin).verifyStudent(student1.address, verificationHash))
        .to.emit(loan, "StudentVerified")
        .withArgs(student1.address, verificationHash);

      // Exceeding 500 USDC initial limit reverts
      await expect(loan.connect(student1).requestLoan(USDC(501))).to.be.revertedWith(
        "Loan: exceeds borrowing limit"
      );

      // Valid 500 USDC request
      await expect(loan.connect(student1).requestLoan(USDC(500)))
        .to.emit(loan, "LoanRequested")
        .withArgs(1, student1.address, USDC(500));

      // Second concurrent loan reverts
      await expect(loan.connect(student1).requestLoan(USDC(100))).to.be.revertedWith(
        "Loan: active loan exists"
      );

      await loan.connect(admin).verifyLoan(1);
      await expect(loan.connect(admin).approveLoan(1))
        .to.emit(loan, "LoanApproved")
        .withArgs(1, USDC(500));

      const beforeBal = await usdc.balanceOf(student1.address);
      await expect(loan.connect(admin).disburseLoan(1))
        .to.emit(loan, "LoanDisbursed")
        .withArgs(1, student1.address, USDC(500));
      const afterBal = await usdc.balanceOf(student1.address);

      expect(afterBal - beforeBal).to.equal(USDC(500));
      const loanData = await loan.getLoan(1);
      expect(loanData.status).to.equal(5); // ACTIVE
      await expect(loan.connect(admin).disburseLoan(1)).to.be.revertedWith("Loan: not approved");
    });

    it("rejects approval when pool has insufficient liquidity", async function () {
      const { usdc, pool, loan, admin, lender, student1 } = await deployFixture();

      await usdc.connect(lender).approve(await pool.getAddress(), USDC(300));
      await pool.connect(lender).deposit(USDC(300));

      await loan
        .connect(admin)
        .verifyStudent(student1.address, ethers.keccak256(ethers.toUtf8Bytes("s1")));
      await loan.connect(student1).requestLoan(USDC(500));
      await loan.connect(admin).verifyLoan(1);

      await expect(loan.connect(admin).approveLoan(1)).to.be.revertedWith(
        "Loan: insufficient pool liquidity"
      );
    });
  });

  describe("Repayment, Reputation Increase & Duplicate Repayment Protection", function () {
    it("completes repayment, updates pool/treasury, increases reputation & limit, and blocks duplicate repayment", async function () {
      const { usdc, pool, treasury, reputation, loan, admin, lender, student1 } =
        await deployFixture();

      await usdc.connect(lender).approve(await pool.getAddress(), USDC(2000));
      await pool.connect(lender).deposit(USDC(2000));

      await loan
        .connect(admin)
        .verifyStudent(student1.address, ethers.keccak256(ethers.toUtf8Bytes("s1")));
      await loan.connect(student1).requestLoan(USDC(500));
      await loan.connect(admin).verifyLoan(1);
      await loan.connect(admin).approveLoan(1);
      await loan.connect(admin).disburseLoan(1);

      // 500 USDC principal + 5% interest (25 USDC) + 1% fee (5 USDC) = 530 USDC
      const outstanding = await loan.getOutstandingBalance(1);
      expect(outstanding).to.equal(USDC(530));

      await usdc.connect(student1).approve(await loan.getAddress(), outstanding);

      await expect(loan.connect(student1).repayLoan(1, outstanding))
        .to.emit(loan, "RepaymentMade")
        .withArgs(1, student1.address, outstanding)
        .and.to.emit(loan, "LoanCompleted")
        .withArgs(1, student1.address)
        .and.to.emit(reputation, "ReputationUpdated")
        .withArgs(student1.address, 50, 550);

      expect(await loan.getOutstandingBalance(1)).to.equal(0);
      expect(await treasury.getBalance()).to.equal(USDC(5));
      expect(await pool.availableLiquidity()).to.equal(USDC(2025));
      expect(await pool.totalLocked()).to.equal(0);

      const rep = await reputation.getReputation(student1.address);
      expect(rep.score).to.equal(550);
      expect(rep.successfulRepayments).to.equal(1);
      expect(rep.borrowingLimit).to.equal(USDC(600));

      // Duplicate repayment protection
      await expect(loan.connect(student1).repayLoan(1, USDC(10))).to.be.revertedWith(
        "Loan: not repayable"
      );
    });
  });

  describe("Overdue, Default Restriction & Access/Pause Controls", function () {
    it("marks loan overdue after 30 days and defaulted after 7-day grace period, restricting future borrowing", async function () {
      const { usdc, pool, reputation, loan, admin, lender, student1 } = await deployFixture();

      await usdc.connect(lender).approve(await pool.getAddress(), USDC(2000));
      await pool.connect(lender).deposit(USDC(2000));

      await loan
        .connect(admin)
        .verifyStudent(student1.address, ethers.keccak256(ethers.toUtf8Bytes("s1")));
      await loan.connect(student1).requestLoan(USDC(500));
      await loan.connect(admin).verifyLoan(1);
      await loan.connect(admin).approveLoan(1);
      await loan.connect(admin).disburseLoan(1);

      // Advance 31 days -> OVERDUE
      await time.increase(31 * 24 * 60 * 60);
      await expect(loan.markOverdue(1))
        .to.emit(loan, "LoanOverdue")
        .withArgs(1, student1.address);

      let loanData = await loan.getLoan(1);
      expect(loanData.status).to.equal(6); // OVERDUE

      // Cannot mark defaulted before grace period ends (37 days total)
      await expect(loan.markDefaulted(1)).to.be.revertedWith("Loan: grace period not expired");

      // Advance 7 more days -> DEFAULTED
      await time.increase(7 * 24 * 60 * 60);
      await expect(loan.markDefaulted(1))
        .to.emit(loan, "LoanDefaulted")
        .withArgs(1, student1.address);

      loanData = await loan.getLoan(1);
      expect(loanData.status).to.equal(8); // DEFAULTED
      expect(await reputation.isBorrowerRestricted(student1.address)).to.equal(true);
      expect(await reputation.getBorrowingLimit(student1.address)).to.equal(0);

      // Restricted borrower cannot request a new loan
      await expect(loan.connect(student1).requestLoan(USDC(100))).to.be.revertedWith(
        "Loan: borrower restricted"
      );
    });

    it("enforces role-restricted treasury withdrawals, reputation updates, and pause controls", async function () {
      const { usdc, treasury, reputation, loan, admin, unauthorized, student1 } =
        await deployFixture();

      // Unauthorized reputation update fails
      await expect(
        reputation.connect(unauthorized).recordSuccessfulRepayment(student1.address, 99)
      ).to.be.reverted;

      // Sponsor subsidy and role-restricted withdrawal
      await usdc.connect(unauthorized).faucet(USDC(100));
      await usdc.connect(unauthorized).approve(await treasury.getAddress(), USDC(100));
      await treasury.connect(unauthorized).depositSubsidy(USDC(100));

      await expect(
        treasury.connect(unauthorized).withdraw(unauthorized.address, USDC(50))
      ).to.be.reverted;

      await expect(treasury.connect(admin).withdraw(admin.address, USDC(50)))
        .to.emit(treasury, "TreasuryWithdrawn")
        .withArgs(admin.address, USDC(50));

      // Pause blocks loan requests
      await loan.connect(admin).pause();
      await expect(loan.connect(student1).requestLoan(USDC(100))).to.be.reverted;
    });

    it("rejects unauthorized verification, approval, disbursement, and pool accounting calls", async function () {
      const { loan, pool, admin, unauthorized, student1 } = await deployFixture();
      const hash = ethers.keccak256(ethers.toUtf8Bytes("access-test"));

      await expect(loan.connect(unauthorized).verifyStudent(student1.address, hash)).to.be.reverted;
      await expect(loan.connect(unauthorized).verifyLoan(1)).to.be.reverted;
      await expect(loan.connect(unauthorized).approveLoan(1)).to.be.reverted;
      await expect(loan.connect(unauthorized).disburseLoan(1)).to.be.reverted;
      await expect(pool.connect(unauthorized).disburseToLoan(1, USDC(1))).to.be.reverted;
      await expect(pool.connect(unauthorized).receiveRepayment(1, USDC(1), 0)).to.be.reverted;

      await loan.connect(admin).verifyStudent(student1.address, hash);
      await loan.connect(student1).requestLoan(USDC(100));
      await expect(loan.connect(unauthorized).approveLoan(1)).to.be.reverted;
    });

    it("accepts partial repayment, preserves the active loan, and releases the full lock only on completion", async function () {
      const { usdc, pool, loan, admin, lender, student1 } = await deployFixture();
      await usdc.connect(lender).approve(await pool.getAddress(), USDC(700));
      await pool.connect(lender).deposit(USDC(700));
      await loan.connect(admin).verifyStudent(student1.address, ethers.keccak256(ethers.toUtf8Bytes("partial")));
      await loan.connect(student1).requestLoan(USDC(500));
      await loan.connect(admin).verifyLoan(1);
      await loan.connect(admin).approveLoan(1);
      await loan.connect(admin).disburseLoan(1);

      await usdc.connect(student1).approve(await loan.getAddress(), USDC(200));
      await loan.connect(student1).repayLoan(1, USDC(200));
      await usdc.connect(student1).approve(await loan.getAddress(), USDC(331));
      await expect(loan.connect(student1).repayLoan(1, USDC(331))).to.be.revertedWith(
        "Loan: exceeds outstanding balance"
      );
      expect((await loan.getLoan(1)).totalRepaid).to.equal(USDC(200));
      expect(await loan.activeLoanId(student1.address)).to.equal(1);
      expect(await pool.totalLocked()).to.equal(USDC(500));

      const remaining = await loan.getOutstandingBalance(1);
      await usdc.connect(student1).approve(await loan.getAddress(), remaining);
      await loan.connect(student1).repayLoan(1, remaining);
      expect(await pool.totalLocked()).to.equal(0);
      expect(await loan.activeLoanId(student1.address)).to.equal(0);
    });

    it("rejects zero amounts and enforces the fixed 30-day and seven-day deadlines", async function () {
      const { usdc, pool, loan, admin, lender, student1 } = await deployFixture();
      await expect(pool.connect(lender).deposit(0)).to.be.revertedWith("Pool: amount must be > 0");
      await loan.connect(admin).verifyStudent(student1.address, ethers.keccak256(ethers.toUtf8Bytes("dates")));
      await expect(loan.connect(student1).requestLoan(0)).to.be.revertedWith("Loan: amount must be > 0");
      await usdc.connect(lender).approve(await pool.getAddress(), USDC(500));
      await pool.connect(lender).deposit(USDC(500));
      await loan.connect(student1).requestLoan(USDC(500));
      await loan.connect(admin).verifyLoan(1);
      await loan.connect(admin).approveLoan(1);
      await loan.connect(admin).disburseLoan(1);
      const data = await loan.getLoan(1);
      expect(data.dueDate - data.startTime).to.equal(30n * 24n * 60n * 60n);
      expect(data.graceEndDate - data.dueDate).to.equal(7n * 24n * 60n * 60n);
      await time.increaseTo(data.dueDate - 1n);
      await expect(loan.markOverdue(1)).to.be.revertedWith("Loan: due date not passed");
      await time.increaseTo(data.graceEndDate - 2n);
      await expect(loan.markDefaulted(1)).to.be.revertedWith("Loan: grace period not expired");
    });
  });

  it("blocks callback reentrancy during repayment token transfers", async function () {
    const [admin, lender, student] = await ethers.getSigners();
    const Token = await ethers.getContractFactory("ReentrantMockUSDC");
    const token = await Token.deploy();
    const Reputation = await ethers.getContractFactory("CampusCredReputation");
    const reputation = await Reputation.deploy(admin.address);
    const Treasury = await ethers.getContractFactory("CampusCredTreasury");
    const treasury = await Treasury.deploy(await token.getAddress(), admin.address);
    const Pool = await ethers.getContractFactory("CampusCredPool");
    const pool = await Pool.deploy(await token.getAddress(), admin.address);
    const Loan = await ethers.getContractFactory("CampusCredLoan");
    const loan = await Loan.deploy(await token.getAddress(), await pool.getAddress(), await reputation.getAddress(), await treasury.getAddress(), admin.address);
    await reputation.grantRole(await reputation.UPDATER_ROLE(), await loan.getAddress());
    await pool.grantRole(await pool.LOAN_CONTRACT_ROLE(), await loan.getAddress());
    await treasury.grantRole(await treasury.FEE_COLLECTOR_ROLE(), await loan.getAddress());
    await token.connect(lender).faucet(USDC(600));
    await token.connect(student).faucet(USDC(600));
    await token.connect(lender).approve(await pool.getAddress(), USDC(600));
    await pool.connect(lender).deposit(USDC(600));
    await loan.verifyStudent(student.address, ethers.keccak256(ethers.toUtf8Bytes("reentrant")));
    await loan.connect(student).requestLoan(USDC(500));
    await loan.verifyLoan(1);
    await loan.approveLoan(1);
    await loan.disburseLoan(1);
    const due = await loan.getOutstandingBalance(1);
    await token.connect(student).approve(await loan.getAddress(), due);
    const callback = loan.interface.encodeFunctionData("repayLoan", [1, USDC(1)]);
    await token.configureCallback(await loan.getAddress(), callback);
    await loan.connect(student).repayLoan(1, due);
    expect(await token.callbackAttempted()).to.equal(true);
    expect(await token.callbackSucceeded()).to.equal(false);
    expect((await loan.getLoan(1)).status).to.equal(7);
  });
});
