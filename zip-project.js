const { execSync } = require('child_process');
const fs = require('fs');

console.log("Packaging project files...");
try {
  // If a submission zip already exists, delete it first
  if (fs.existsSync('investment_agent_submission.zip')) {
    fs.unlinkSync('investment_agent_submission.zip');
  }

  // Define the core project files to include in the submission
  const filesToInclude = [
    'src',
    'public',
    'package.json',
    'package-lock.json',
    'tsconfig.json',
    'next.config.ts',
    'eslint.config.mjs',
    'README.md',
    '.gitignore',
    'llm_chat_transcript.jsonl'
  ];

  const existingFiles = filesToInclude.filter(f => fs.existsSync(f));
  const filesStr = existingFiles.join(', ');

  console.log(`Files to package: ${filesStr}`);
  
  if (process.platform === 'win32') {
    // Windows PowerShell command
    execSync(`powershell -Command "Compress-Archive -Path ${filesStr} -DestinationPath investment_agent_submission.zip -Force"`, { stdio: 'inherit' });
  } else {
    // Unix command
    execSync(`zip -r investment_agent_submission.zip ${existingFiles.join(' ')}`, { stdio: 'inherit' });
  }

  console.log("\n✅ Project successfully packaged into 'investment_agent_submission.zip'!");
} catch (error) {
  console.error("\n❌ Failed to package project files:", error.message);
  process.exit(1);
}
