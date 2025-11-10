// Init - Initialize program token accounts
// No imports needed: web3, anchor, pg and more are globally available

console.log("My address:", pg.wallet.publicKey.toString());
const balance = await pg.connection.getBalance(pg.wallet.publicKey);
console.log(`My balance: ${balance / web3.LAMPORTS_PER_SOL} SOL`);

// Function to create the program token account
async function createProgramTokenAccount(tokenMint) {
  try {
    // Compute the vault authority PDA
    const [vaultAuthority] = await web3.PublicKey.findProgramAddress(
      [Buffer.from("vault"), tokenMint.toBuffer()],
      pg.program.programId
    );

    // Compute the program ATA
    const programATA = await anchor.utils.token.associatedAddress({
      mint: tokenMint,
      owner: vaultAuthority,
    });

    console.log(`\n=== Creating program token account ===`);
    console.log("Token mint:", tokenMint.toString());
    console.log("Vault Authority:", vaultAuthority.toString());
    console.log("Program ATA:", programATA.toString());

    // Check whether the account already exists
    const accountInfo = await pg.connection.getAccountInfo(programATA);
    if (accountInfo) {
      console.log("✅ Program token account already exists");
      return programATA;
    }

    // Call the program to create the account
    const createTx = await pg.program.methods
      .createProgramTokenAccount()
      .accounts({
        programTokenAccount: programATA,
        tokenMint: tokenMint,
        vaultAuthority: vaultAuthority,
        payer: pg.wallet.publicKey,
        tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
        associatedTokenProgram: anchor.utils.token.ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: web3.SystemProgram.programId,
      })
      .rpc();

    console.log(`✅ Program token account created successfully`);
    console.log(`Transaction signature: ${createTx}`);
    return programATA;
  } catch (error) {
    console.log(`❌ Failed to create program token account:`, error.message);
    throw error;
  }
}

// Token information
const tokenMint1 = new web3.PublicKey(
  "46TfUxewP8FftqfN8QJYjeBktGziPkgKrejYEzrazFHa"
);
// PDA: CwtMAnrzqSCy7mzHnbGt4pBvqvQQSy7FBfdjycRFHEVy
// Program ATA: 7YpntAGzd9461ZKELWEySxTysXHEHDikr43pa9kP3tfi

const tokenMint2 = new web3.PublicKey(
  "5SWf8B895w5C2fDG4KXmEAE2ZZaeU6VYckWJ9BNbarBC"
);
// PDA: Fm7neawTEPWvaD6zrSHjisrqzFKRh9yJSEhw42xVGLsk
// Program ATA: 9Z2PkWSauKLQfcLMB5eKpR3GcChvxLnxjXZf4WAtiNbq

console.log("\n=== Initializing program token accounts ===");
console.log("Token 1 information:");
console.log("  Mint:", tokenMint1.toString());
console.log("  Decimals: 9");

console.log("Token 2 information:");
console.log("  Mint:", tokenMint2.toString());
console.log("  Decimals: 6");

// Run initialization - create program token accounts
try {
  console.log("\n🔧 Initializing program account for token 1");
  await createProgramTokenAccount(tokenMint1);

  console.log("\n🔧 Initializing program account for token 2");
  await createProgramTokenAccount(tokenMint2);

  console.log("\n✅ All program token accounts initialized");
} catch (error) {
  console.log("Error occurred during initialization:", error.message);
}

console.log("\n=== Initialization completed ===");
console.log("Program ID:", pg.program.programId.toString());
