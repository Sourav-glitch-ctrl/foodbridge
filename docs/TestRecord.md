# Verification record

Tested in an isolated Linux workspace with Node 24, MongoDB 7.0.24, Newman and headless Chromium. Windows setup is documented but was not run on Windows.

| Check | Observed outcome |
|---|---|
| npm run build | Vite built the client successfully. |
| npm test | Passed. Two parallel reservations produced one 200 and one 409. A different NGO could not release the winner’s reservation. Past deadlines and anonymous reads were rejected in the tested cases. |
| Postman collection via Newman | 26 requests, 26 assertions, zero failures. See Newman-results.txt for the individual results. |
| Browser in development and compiled modes | Donor at 1250px and NGO at 390px signed in. Reservation, confirmation, creation, edit, withdrawal and deletion passed. Neither initial dashboard overflowed horizontally. |

## Debugging notes

- Startup failed because loadEnvFile was imported from node:fs. Switched to process.loadEnvFile on Node 22+ and reran startup and tests.
- The browser stayed on Available after Reserve when the request had no body. The Fetch helper now sends an empty JSON object for actions. Replayed the reservation through collection successfully.

## Live checks for the team

Check backward navigation, a 30-second refresh in a second window, and persistence after restarting on the presentation laptop. These are rehearsal steps. No public hosting or independent NGO verification is included.
