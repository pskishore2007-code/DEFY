import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ethers } from "ethers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEMO_ABI = [
  "function faucet(uint256 amount)",
  "function approve(address spender,uint256 amount) returns(bool)",
  "function deposit(uint256 amount)",
  "function totalSupplied() view returns(uint256)",
  "function verifyStudent(address student,bytes32 verificationHash)",
  "function requestLoan(uint256 amount) returns(uint256)",
  "function nextLoanId() view returns(uint256)",
  "function verifyLoan(uint256 loanId)",
  "function approveLoan(uint256 loanId)",
  "function disburseLoan(uint256 loanId)",
  "function repayLoan(uint256 loanId,uint256 amount)",
  "function markOverdue(uint256 loanId)",
  "function markDefaulted(uint256 loanId)",
  "function getLoan(uint256 loanId) view returns(tuple(uint256 id,address borrower,uint256 principal,uint256 interestAmount,uint256 feeAmount,uint256 totalRepaid,uint256 startTime,uint256 dueDate,uint256 graceEndDate,uint8 status))",
  "function requestLoan(uint256 amount) returns(uint256)",
  "event LoanRequested(uint256 indexed loanId,address indexed borrower,uint256 amount)",
];

function step(label: string, tx: ethers.TransactionResponse) {
  return tx.wait().then((receipt) => ({ label, hash: tx.hash, blockNumber: receipt?.blockNumber ?? null }));
}

export async function POST() {
  if (process.env.NODE_ENV === "production" || process.env.CAMPUSCRED_LOCAL_DEMO !== "true") {
    return NextResponse.json({ error: "Local demo runner is disabled. Enable CAMPUSCRED_LOCAL_DEMO=true in development." }, { status: 403 });
  }

  try {
    const manifestPath = path.resolve(process.cwd(), "..", "deployment.json");
    const deployment = JSON.parse(await readFile(manifestPath, "utf8")) as {
      network: string | null; chainId: number | null; contracts: Record<string, string | null>;
    };
    if (deployment.chainId !== 31337 || !["hardhat", "localhost"].includes(deployment.network || "")) {
      return NextResponse.json({ error: "Demo runner only operates against a local Hardhat deployment (chain 31337)." }, { status: 403 });
    }
    const rpcUrl = process.env.DEMO_RPC_URL || "http://127.0.0.1:8545";
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const network = await provider.getNetwork();
    if (network.chainId !== BigInt(31337)) return NextResponse.json({ error: "Configured demo RPC is not local Hardhat chain 31337." }, { status: 403 });
    const required = ["MockUSDC", "CampusCredPool", "CampusCredLoan", "CampusCredReputation"];
    if (required.some((name) => !deployment.contracts[name] || !ethers.isAddress(deployment.contracts[name]!))) {
      return NextResponse.json({ error: "Deploy CampusCred locally before running the judge demo." }, { status: 409 });
    }

    const admin = await provider.getSigner(0);
    const sponsor = await provider.getSigner(1);
    const student = await provider.getSigner(2);
    const defaultStudent = await provider.getSigner(3);
    const adminAddress = await admin.getAddress();
    const sponsorAddress = await sponsor.getAddress();
    const studentAddress = await student.getAddress();
    const defaultAddress = await defaultStudent.getAddress();
    const token = new ethers.Contract(deployment.contracts.MockUSDC!, DEMO_ABI, admin);
    const pool = new ethers.Contract(deployment.contracts.CampusCredPool!, DEMO_ABI, sponsor);
    const loanAdmin = new ethers.Contract(deployment.contracts.CampusCredLoan!, DEMO_ABI, admin);
    const reputation = new ethers.Contract(deployment.contracts.CampusCredReputation!, [
      "function getReputation(address borrower) view returns(uint256 score,uint256 successfulRepayments,uint256 lateRepayments,uint256 defaultedLoans,uint256 borrowingLimit,bool restricted)",
    ], provider);
    const loanStudent = loanAdmin.connect(student) as ethers.Contract;
    const loanDefaultStudent = loanAdmin.connect(defaultStudent) as ethers.Contract;
    if (await loanAdmin.nextLoanId() !== BigInt(1)) {
      return NextResponse.json({ error: "This deployment already has loan history. Reset the local Hardhat chain and redeploy before replaying the judge scenario." }, { status: 409 });
    }
    const loanIdOf = (receipt: ethers.TransactionReceipt) => {
      for (const log of receipt.logs) {
        try { const parsed = loanAdmin.interface.parseLog(log); if (parsed?.name === "LoanRequested") return parsed.args.loanId as bigint; }
        catch { /* unrelated contract event */ }
      }
      throw new Error("LoanRequested event was missing from the confirmed transaction.");
    };

    const transactions: Array<{ label: string; hash: string; blockNumber: number | null }> = [];
    const run = async (label: string, tx: ethers.TransactionResponse) => { const result = await step(label, tx); transactions.push(result); return result; };
    const sponsorToken = token.connect(sponsor) as ethers.Contract;
    const tokenStudent = token.connect(student) as ethers.Contract;
    const tokenDefault = token.connect(defaultStudent) as ethers.Contract;
    await run("Sponsor mints 10,000 test MockUSDC", await sponsorToken.faucet(BigInt("10000000000")));
    await run("Sponsor approves pool deposit", await sponsorToken.approve(deployment.contracts.CampusCredPool!, BigInt("10000000000")));
    await run("Sponsor deposits 10,000 MockUSDC", await pool.deposit(BigInt("10000000000")));
    await run("Fund first student with test MockUSDC", await tokenStudent.faucet(BigInt("1000000000")));
    await run("Fund second student with test MockUSDC", await tokenDefault.faucet(BigInt("500000000")));

    const verifyHash = ethers.keccak256(ethers.toUtf8Bytes(`campuscred-demo:${studentAddress}`));
    await run("Verify first student (mock college check)", await loanAdmin.verifyStudent(studentAddress, verifyHash));
    const requestOneTx = await loanStudent.requestLoan(BigInt("500000000"));
    const requestOneReceipt = await requestOneTx.wait();
    if (!requestOneReceipt) throw new Error("First loan request was not confirmed.");
    transactions.push({ label: "Student requests 500 MockUSDC", hash: requestOneTx.hash, blockNumber: requestOneReceipt.blockNumber });
    const loanOneId = loanIdOf(requestOneReceipt);
    await run("Approve first loan", await loanAdmin.verifyLoan(loanOneId));
    await run("Authorize first loan", await loanAdmin.approveLoan(loanOneId));
    await run("Disburse first loan to student", await loanAdmin.disburseLoan(loanOneId));
    const loanOne = await loanAdmin.getLoan(loanOneId);
    const loanOneTotal = loanOne.principal + loanOne.interestAmount + loanOne.feeAmount;
    await run("Approve first student repayment", await tokenStudent.approve(deployment.contracts.CampusCredLoan!, loanOneTotal));
    await run("Student repays principal, interest, and fee", await loanStudent.repayLoan(loanOneId, loanOneTotal));
    const firstRep = await reputation.getReputation(studentAddress);

    await run("Mock-verify second student", await loanAdmin.verifyStudent(defaultAddress, ethers.keccak256(ethers.toUtf8Bytes(`campuscred-demo:${defaultAddress}`))));
    const requestTwoTx = await loanDefaultStudent.requestLoan(BigInt("500000000"));
    const requestTwoReceipt = await requestTwoTx.wait();
    if (!requestTwoReceipt) throw new Error("Second loan request was not confirmed.");
    transactions.push({ label: "Second student requests 500 MockUSDC", hash: requestTwoTx.hash, blockNumber: requestTwoReceipt.blockNumber });
    const loanTwoId = loanIdOf(requestTwoReceipt);
    await run("Approve second loan", await loanAdmin.verifyLoan(loanTwoId));
    await run("Authorize second loan", await loanAdmin.approveLoan(loanTwoId));
    await run("Disburse second student loan", await loanAdmin.disburseLoan(loanTwoId));

    await provider.send("evm_increaseTime", [38 * 24 * 60 * 60]);
    await provider.send("evm_mine", []);
    await run("Mark second loan overdue", await loanAdmin.markOverdue(loanTwoId));
    await run("Mark second loan defaulted after grace period", await loanAdmin.markDefaulted(loanTwoId));
    let futureBorrowingBlocked = false;
    try { await loanDefaultStudent.requestLoan.staticCall(BigInt("100000000")); }
    catch { futureBorrowingBlocked = true; }
    if (!futureBorrowingBlocked) throw new Error("Default restriction check failed: second student remains eligible to request.");
    const finalRep = await reputation.getReputation(studentAddress);
    const defaultRep = await reputation.getReputation(defaultAddress);
    const poolTotal = await new ethers.Contract(deployment.contracts.CampusCredPool!, DEMO_ABI, provider).totalSupplied();

    return NextResponse.json({
      network: "Local Hardhat test chain (31337)",
      accounts: { admin: adminAddress, sponsor: sponsorAddress, firstStudent: studentAddress, defaultedStudent: defaultAddress },
      transactions,
      results: {
        sponsorDeposit: "10000.00",
        firstLoanId: loanOneId.toString(),
        firstLoanStatus: "COMPLETED",
        firstReputationScore: Number(firstRep.score),
        firstRepaymentCount: Number(firstRep.successfulRepayments),
        increasedBorrowingLimit: ethers.formatUnits(firstRep.borrowingLimit, 6),
        secondLoanId: loanTwoId.toString(),
        secondLoanStatus: "DEFAULTED",
        defaultedStudentRestricted: Boolean(defaultRep.restricted),
        futureBorrowingBlocked,
        poolSupplied: ethers.formatUnits(poolTotal, 6),
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Local demo transaction flow failed." }, { status: 500 });
  }
}
