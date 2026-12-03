import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const configExample = readFileSync('server/services/emailService.ts', 'utf8');
const sample = configExample.split('\n').find(line => line.startsWith('// EMAIL_TO_OWNER') && line.includes("owner's private inbox"));
const recipient = sample?.match(/\(e\.g\. ([^\s@()]+@[^\s@()]+)\)/)?.[1];
if (!recipient || createHash('sha256').update(recipient).digest('hex') !== 'bd4af4018b4632f103a50b7cf0770435b8bc83e62e9ea3799ff15de07209c090') {
  throw new Error('The configured staging acceptance mailbox does not match the approved recipient.');
}
execFileSync(process.execPath, ['deploy/staging/acceptance/three-forms.mjs', '--live'], {
  stdio: 'inherit', env: { ...process.env, SUREAY_QA_RECIPIENT: recipient },
});
