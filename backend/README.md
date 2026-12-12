# JCI Blood Connect API

## Local MongoDB replica set on Windows

Requester donation confirmation, requester fulfillment decisions, donation correction review, and
donor assignment use MongoDB transactions. A donation confirmation records the actual date and
optional notes; the requester separately decides whether the requirement is fulfilled. A standalone
`mongod` cannot run those workflows. Keep transaction checks enabled; configure the local MongoDB
server as a single-node replica set instead.

On startup, the API safely maps legacy request statuses to the current status set without deleting
requests, assignments, donations, corrections, or audit records. Legacy quantity fields may remain
in existing MongoDB documents, but the current models and APIs do not use or return those fields.

1. Inspect the running service and its existing config from **elevated PowerShell**:

   ```powershell
   Get-Service -Name MongoDB
   $service = Get-CimInstance Win32_Service -Filter "Name='MongoDB'"
   $service | Select-Object Name, State, StartMode, PathName
   $config = 'C:\Program Files\MongoDB\Server\8.2\bin\mongod.cfg'
   Get-Content -LiteralPath $config
   ```

   The config path above is the one currently used by this machine's `MongoDB` service. If the
   service output differs, use its actual `--config` path and inspect that file before editing.
   The current config uses the existing data directory
   `C:\Program Files\MongoDB\Server\8.2\data`; do not change or recreate it.
2. Back up the inspected config, then edit it as administrator:

   ```powershell
   $backup = "$config.$(Get-Date -Format 'yyyyMMdd-HHmmss').bak"
   Copy-Item -LiteralPath $config -Destination $backup
   notepad.exe $config
   ```

   Add this top-level YAML setting, merging it into any existing `replication:` section rather than
   creating a duplicate:

   ```yaml
   replication:
     replSetName: rs0
   ```

   Save without changing `storage.dbPath`, `net.port`, or other existing settings.
3. Restart the service and verify it is running:

   ```powershell
   Restart-Service -Name MongoDB
   Get-Service -Name MongoDB
   ```

4. Initialize **only if not already initialized**. Start `mongosh`:

   ```powershell
   mongosh --host 127.0.0.1 --port 27017
   ```

   At the `mongosh` prompt:

   ```javascript
   try {
     print("Replica set: " + rs.status().set);
   } catch (error) {
     if (error.codeName !== "NotYetInitialized") throw error;
     printjson(rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "127.0.0.1:27017" }] }));
   }
   rs.status()
   ```

   Wait until the member state is `PRIMARY`. Verify the advertised primary and set name:

   ```javascript
   const hello = db.adminCommand({ hello: 1 });
   printjson({ setName: hello.setName, isWritablePrimary: hello.isWritablePrimary });
   ```

   Expected: `setName: "rs0"` and `isWritablePrimary: true`. Do not run `rs.initiate()` again if
   the replica set is already initialized.
5. The local `backend\.env` and `.env.example` use:

   ```dotenv
   MONGODB_URI=mongodb://127.0.0.1:27017/jci_blood_connect?replicaSet=rs0
   ```

   Restart the API from the backend directory after the MongoDB member is PRIMARY:

   ```powershell
   Set-Location 'C:\Users\DELL\Downloads\jci-blood-connect-frontend-v2\backend'
   npm run dev
   ```

   In another PowerShell window, verify the API health response:

   ```powershell
   Invoke-RestMethod http://127.0.0.1:5000/api/health
   ```

   The startup log must say the replica set is `PRIMARY`. In Admin, use an existing active request
   and real eligible donors, select multiple donors, and confirm the assignment. To verify persisted
   data in `mongosh`, substitute that request's existing ObjectId:

   ```javascript
   const requestId = ObjectId("EXISTING_REQUEST_OBJECT_ID");
   db.bloodrequests.findOne({ _id: requestId }, { status: 1 });
   db.assignments.find({ bloodRequest: requestId }, { donor: 1, status: 1 });
   db.notifications.find({ request: requestId, category: "Assignments" }, { recipient: 1, title: 1, assignment: 1 });
   ```

   Assignments and their donor/requester notifications are written in one transaction. Reloading
   the Admin request detail and requester notifications should show the same persisted records.

If MongoDB is installed as a manually started process rather than a Windows service, stop that
process cleanly and restart the existing data directory with `mongod --replSet rs0 --dbpath
"C:\path\to\your\data"` before initializing it. Do not start a second `mongod` against the same
data directory. A managed MongoDB service that does not permit replica-set configuration must be
replaced with a supported replica-set deployment; the API deliberately returns a service error
instead of bypassing transactions.

## Run the API

```powershell
cd backend
npm install
Copy-Item .env.example .env
# Set a strong JWT_SECRET and your administrator credentials in .env.
npm run dev
```

The Admin and user frontends run separately from `frontend\admin` and `frontend`.
