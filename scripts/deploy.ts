import { ethers, network as hardhatNetwork } from "hardhat";
import { writeFile } from "fs/promises";
import path from "path";

const ALLOWED_NETWORKS: Record<string, number> = {
  hardhat: 31337,
  localhost: 31337,
  sepolia: 11155111,
  amoy: 80002,
};

async function main() {
  const network = await ethers.provider.getNetwork();
  const networkName = hardhatNetwork.name;
  const expectedChainId = ALLOWED_NETWORKS[networkName];
  if (expectedChainId === undefined || Number(network.chainId) !== expectedChainId) {
    throw new Error(`Deployment blocked: ${networkName} (chain ${network.chainId}) is not an approved CampusCred testnet.`);
  }

  const [deployer] = await ethers.getSigners();
  if (!deployer) throw new Error("No deployer account is available for this network.");
  console.log("Deploying CampusCred contracts with account:", deployer.address);
  console.log(`Validated testnet: ${networkName} (${network.chainId})`);

  // 1. Deploy MockUSDC (6 decimals, testnet only)
  const MockUSDC = await ethers.getContractFactory("MockUSDC");
  const mockUSDC = await MockUSDC.deploy(deployer.address);
  await mockUSDC.waitForDeployment();
  const usdcAddress = await mockUSDC.getAddress();

  // 2. Deploy CampusCredReputation
  const Reputation = await ethers.getContractFactory("CampusCredReputation");
  const reputation = await Reputation.deploy(deployer.address);
  await reputation.waitForDeployment();
  const reputationAddress = await reputation.getAddress();

  // 3. Deploy CampusCredTreasury
  const Treasury = await ethers.getContractFactory("CampusCredTreasury");
  const treasury = await Treasury.deploy(usdcAddress, deployer.address);
  await treasury.waitForDeployment();
  const treasuryAddress = await treasury.getAddress();

  // 4. Deploy CampusCredPool
  const Pool = await ethers.getContractFactory("CampusCredPool");
  const pool = await Pool.deploy(usdcAddress, deployer.address);
  await pool.waitForDeployment();
  const poolAddress = await pool.getAddress();

  // 5. Deploy CampusCredLoan
  const Loan = await ethers.getContractFactory("CampusCredLoan");
  const loan = await Loan.deploy(
    usdcAddress,
    poolAddress,
    reputationAddress,
    treasuryAddress,
    deployer.address
  );
  await loan.waitForDeployment();
  const loanAddress = await loan.getAddress();

  // 6. Configure cross-contract roles
  const UPDATER_ROLE = await reputation.UPDATER_ROLE();
  await (await reputation.grantRole(UPDATER_ROLE, loanAddress)).wait();

  const LOAN_CONTRACT_ROLE = await pool.LOAN_CONTRACT_ROLE();
  await (await pool.grantRole(LOAN_CONTRACT_ROLE, loanAddress)).wait();

  const FEE_COLLECTOR_ROLE = await treasury.FEE_COLLECTOR_ROLE();
  await (await treasury.grantRole(FEE_COLLECTOR_ROLE, loanAddress)).wait();

  const deployment = {
    project: "CampusCred",
    environment: "testnet-only",
    network: networkName,
    chainId: Number(network.chainId),
    deployer: deployer.address,
    deployedAt: new Date().toISOString(),
    contracts: {
      MockUSDC: usdcAddress,
      CampusCredPool: poolAddress,
      CampusCredLoan: loanAddress,
      CampusCredReputation: reputationAddress,
      CampusCredTreasury: treasuryAddress,
    },
  };
  const deploymentPath = path.resolve(__dirname, "..", "deployment.json");
  await writeFile(deploymentPath, `${JSON.stringify(deployment, null, 2)}\n`, "utf8");

  console.log("\n=== CampusCred Deployed Addresses ===");
  console.log(`MockUSDC:             ${usdcAddress}`);
  console.log(`CampusCredPool:       ${poolAddress}`);
  console.log(`CampusCredLoan:       ${loanAddress}`);
  console.log(`CampusCredReputation: ${reputationAddress}`);
  console.log(`CampusCredTreasury:   ${treasuryAddress}`);
  console.log(`Deployment manifest:  ${deploymentPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
