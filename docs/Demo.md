# Five-minute group demonstration

Before class, run npm run demo once and npm run dev. Use a normal browser window for the donor and a private one for the NGO. Keep the server running. Use invented contacts. If sample food has expired, publish a fresh listing.

| Time | Suggested presenter | What to show |
|---|---|---|
| 0–1 min | 1 · Planning and UI | Explain how two volunteers can make a wasted trip for the same food. Sign in as donor and post 15 portions of pulao in Vashi with a deadline one hour ahead. Edit to 18. |
| 1–2 min | 2 · API | In the NGO window refresh, search Vashi, show that contact is hidden, then reserve. Point to the PATCH request in Network. Release and reserve again. |
| 2–3 min | 3 · Data | Open MongoDB Compass → foodbridge → donations. Find the listing by food. Show donor, ngo, status and deadline. Refresh the donor window, open Reserved and confirm the simulated collection. Refresh Compass and show collectedAt. |
| 3–4 min | 4 · Testing | Refresh the NGO page and show History and the updated portion count. Create a disposable second listing, withdraw and delete it. Show the Postman summary and the concurrent test. |
| 4–5 min | Everyone | Explain limits and take questions. With three members, split the last segment across the first three speakers. |

## Questions for every member

1. Why MongoDB? A single donation stores the current reservation. An atomic conditional update can enforce one NGO per listing without a multi-document transaction.
2. Why does the second reservation fail? After the first write, status no longer matches Available. The second request receives 409.
3. What does the browser store? React keeps the current list and filters. A cookie carries a session identifier. Password hashes and donations live in MongoDB.
4. Is a hidden button enough? No. The API checks role and ownership even for manual requests. An authenticated NGO cannot edit a donor listing.
5. Why did the dashboard change after refresh? The client calls GET after a change and polls every 30 seconds. Other windows can also refresh manually.
6. Is expiry a scheduled task? No. The server compares the deadline with its clock on reads and writes. The raw record can still say Available after expiry.
7. How do you prove persistence? Restart the app, sign in again and query the same record in Compass. In-memory sessions end on restart.
8. What does a portion mean? A donor-provided count. A collected listing contributes its full quantity once. It does not measure how many people ate.
9. What would public deployment require? Verified organisations, secure hosting, durable session storage, abuse controls, data retention and food handling procedures.
