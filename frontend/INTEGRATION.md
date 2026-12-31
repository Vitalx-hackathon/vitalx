# Integration notes
Contracts are in `src/types/contracts.ts`. They are proposals, not the official runtime's API.

| Contract | Owner |
|---|---|
| Runtime setup, network loading | Person 1 and 3 |
| Messages, execution events | Person 2 |
| Approvals, errors | Person 1, 2 and 4 |

Next: copy the official `skills/agentify-website/runtime/` folder unchanged (as the challenge README says), read its README, then write an adapter in `src/runtime/runtime-client.ts`.

Run: `npm install` then `npm run dev`.
