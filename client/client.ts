// Client - Token transfer client example (fixed version)
// No imports needed: web3, anchor, pg and more are globally available

console.log("My address:", pg.wallet.publicKey.toString());
const balance = await pg.connection.getBalance(pg.wallet.publicKey);
console.log(`My balance: ${balance / web3.LAMPORTS_PER_SOL} SOL`);

// Ultra-simplified transfer function - the user only needs to pass 3 parameters
async function simpleTransfer(tokenMint, receiverWallet, amount, decimals) {
  try {
    // ✅ Fix: compute the correct vault authority PDA
    const [vaultAuthority] = await web3.PublicKey.findProgramAddress(
      [Buffer.from("vault"), tokenMint.toBuffer()], // Use "vault" + mint
      pg.program.programId
    );

    // ✅ Fix: use the correct vault authority to derive the sender ATA
    const senderATA = await anchor.utils.token.associatedAddress({
      mint: tokenMint,
      owner: vaultAuthority, // Use vault authority instead of the program ID
    });

    const receiverATA = await anchor.utils.token.associatedAddress({
      mint: tokenMint,
      owner: receiverWallet,
    });

    console.log(`\n=== Transferring ${amount} tokens ===`);
    console.log("Token mint:", tokenMint.toString());
    console.log("Vault Authority:", vaultAuthority.toString());
    console.log("Sender ATA:", senderATA.toString());
    console.log("Receiver wallet:", receiverWallet.toString());
    console.log("Receiver ATA:", receiverATA.toString());

    // Check whether the sender ATA exists
    try {
      const senderATAInfo = await pg.connection.getAccountInfo(senderATA);
      if (!senderATAInfo) {
        console.log("❌ Sender ATA does not exist:", senderATA.toString());
        console.log(
          "💡 Tip: Please run create_program_token_account first to create the program token account"
        );
        throw new Error(
          "Sender ATA does not exist, please create the program token account first"
        );
      } else {
        console.log("✅ Sender ATA exists");
        // Parse token account information
        const tokenAccountData = await pg.connection.getParsedAccountInfo(
          senderATA
        );
        if (
          tokenAccountData.value &&
          tokenAccountData.value.data &&
          "parsed" in tokenAccountData.value.data
        ) {
          const parsedData = tokenAccountData.value.data.parsed;
          console.log("Sender ATA owner:", parsedData.info.owner);
          console.log("Sender ATA mint:", parsedData.info.mint);
          console.log(
            "Sender ATA amount:",
            parsedData.info.tokenAmount.uiAmount
          );
        }
      }
    } catch (error) {
      console.log("❌ Failed to check sender ATA:", error.message);
      throw error;
    }

    const transferAmount = amount * 10 ** decimals;
    console.log("Transfer amount:", transferAmount.toString());

    // ✅ Fix: call the program to transfer tokens with the correct parameters and account names
    const transferTx = await pg.program.methods
      .transferTokens(
        new anchor.BN(transferAmount) // 只需要 amount 参数
      )
      .accounts({
        fromTokenAccount: senderATA,
        toTokenAccount: receiverATA,
        tokenMint: tokenMint,
        toWallet: receiverWallet,
        vaultAuthority: vaultAuthority, // Fix: use the correct account name
        payer: pg.wallet.publicKey, // Fix: use the correct account name
        tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
        associatedTokenProgram: anchor.utils.token.ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: web3.SystemProgram.programId,
      })
      .rpc();

    console.log(`✅ Transfer successful: ${amount} tokens (decimals: ${decimals})`);
    console.log(`Transaction signature: ${transferTx}`);
    return transferTx;
  } catch (error) {
    console.log(`❌ Transfer failed:`, error.message);
    console.log("Error details:", error);
    throw error;
  }
}

// Token transfer example
console.log("\n=== Token transfer example ===");

// Token information
const tokenMint1 = new web3.PublicKey(
  "46TfUxewP8FftqfN8QJYjeBktGziPkgKrejYEzrazFHa"
);
const tokenMint2 = new web3.PublicKey(
  "5SWf8B895w5C2fDG4KXmEAE2ZZaeU6VYckWJ9BNbarBC"
);

// Receiver wallet address
const receiverWallet = new web3.PublicKey(
  "FQnMNMoQJmMT9G6eZfUADXnyizX1vo2gMo4JBQjeWPU5"
);

console.log("Token 1 information:");
console.log("  Mint:", tokenMint1.toString());
console.log("  Decimals: 9");

console.log("Token 2 information:");
console.log("  Mint:", tokenMint2.toString());
console.log("  Decimals: 6");

console.log("Receiver wallet:", receiverWallet.toString());

// Execute transfers - full flow
try {
  // SPL transfer
  console.log("\n💸 Executing transfer");
  await simpleTransfer(tokenMint1, receiverWallet, 1, 9);

  // USDT transfer
  await simpleTransfer(tokenMint2, receiverWallet, 2, 6);
} catch (error) {
  console.log("Error occurred during transfer:", error.message);
  console.log(
    "💡 Tip: If you encounter 'Sender ATA does not exist', run init.ts to create the program token account"
  );
}

console.log("\n=== Operation completed ===");
console.log("Program ID:", pg.program.programId.toString());
