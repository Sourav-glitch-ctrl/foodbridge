# FoodBridge

A local MERN project for coordinating surplus food pickups. Donors publish a quantity and a deadline. An NGO reserves the whole listing, and the donor confirms the handoff.

## Start in VS Code on Windows

1. Extract the ZIP. Select File → Open Folder and choose FoodBridge, the folder containing package.json.
2. Use Node.js 22 or 24 with npm, plus MongoDB Community Server. Compass alone is a viewer. If installed as a Windows service, press Win + R, enter services.msc and start MongoDB Server if stopped.
3. Open Terminal → New Terminal. Run the following commands in order. Skip the demo command for a blank database.

    npm install
    npm run demo
    npm run dev

4. Open http://127.0.0.1:3000 in your browser. Keep the terminal running. Press Ctrl+C to stop. Next time run only npm run dev.

If PowerShell blocks npm.ps1, use npm.cmd instead of npm or select Command Prompt in VS Code. If port 3000 is busy, stop the other server using it. The first install needs internet access.

## Try both roles

| Account | Email | Password |
| --- | --- | --- |
| Donor | donor@example.test | Bridge123 |
| NGO | ngo@example.test | Bridge123 |

These accounts exist only after npm run demo. The command adds three fictional listings and skips setup if either demo email already exists. Listings expire after 2–7 hours. Add a new one as the donor whenever you need more.

1. Sign in as the donor. Click New donation and enter sample details with a future deadline.
2. Open a private browser window at the same URL. Sign in as the NGO. Search for the area or food and reserve the listing. The address and contact appear in Reserved.
3. Return to the donor window. Click Refresh beside History, then Reserved. Confirm collection after the simulated pickup. Both accounts can now see the record in History. The dashboard refreshes every 30 seconds.
4. You can also release a reservation as the NGO or withdraw an unreserved listing as the donor. Past-deadline listings cannot be reserved or collected.

## Code guide

- client/main.jsx contains the React login, listing form, dashboard and cards. client/style.css handles layout.
- server/server.js starts Express and Vite together. server/api.js handles authentication, role checks and updates. server/models.js defines the MongoDB schemas.
- MongoDB defaults to mongodb://127.0.0.1:27017/foodbridge. To override, set MONGO_URI in the terminal before starting. Never commit credentials.
- npm test runs workflow.test.js against a temporary database on the same MongoDB server. It deletes only that temporary database afterwards.
- npm run build followed by npm start serves the compiled React app locally.

## Scope

For local demonstrations with fictional details. Accounts and listings persist in MongoDB. Sessions are in memory, so sign in again after restarting. Area search uses text, not GPS. Statistics count listed portions marked collected. NGO registration is self-declared. There is no verification of organisations, food quality or pickup claims. Keep this version local and remove demo accounts before adapting it for real users.

## Capstone additions

The first run creates .env from .env.example and generates a random session secret. Keep .env private. Node 22 or 24 is required. The default database is the same foodbridge database used in the earlier version. Existing records remain visible. Stop the old server before starting this one.

- Edit an Available listing before reservation. Withdraw it, then use History → Delete listing to remove it permanently. Collected records stay in History.
- Browser routes are #/available, #/reserved and #/history. Use Back and Forward to switch views.
- The server listens on the laptop only. Use two separate browser sessions for the demo.
- The report and slides are in docs. Open Presentation.pdf in full screen. Review Demo.md for roles and questions.
- To run the API collection on Windows, use a separate PowerShell terminal in this folder with the normal server stopped. Set $env:MONGO_URI = "mongodb://127.0.0.1:27017/foodbridge_practice" then run npm run dev. Import docs/FoodBridge.postman_collection.json into Postman and run the entire collection in order with cookies enabled. Alternatively run npx newman run docs/FoodBridge.postman_collection.json in another terminal. Each run creates two fictional accounts and one collected donation. Close the practice terminal afterwards.
- npm test runs the isolated concurrency and access tests. docs/TestRecord.md lists results.
- Git history is included as FoodBridge.bundle next to the project folder. From the extracted parent folder run git clone FoodBridge.bundle FoodBridge-Team to work in a Git checkout. Use the same install instructions there. The bundle is a local snapshot. Add your own remote for your group submission.
