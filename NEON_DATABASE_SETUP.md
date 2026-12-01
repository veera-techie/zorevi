# Shared Neon database setup

The backend uses the shared Neon PostgreSQL project and its `testing` branch. The Neon Console is the browser interface for viewing tables and data; it is separate from the backend URL. Everyone who needs to inspect the database must sign in to Neon and be invited to the project.

## View tables and data in Neon

1. Open [Neon Console](https://console.neon.tech) and sign in.
2. Ask the project owner to invite your Neon account to the Zorevi project and grant the access you need. In the current permissions model, `Editor` access can connect, query, and edit project resources; `Viewer` can see project metadata but cannot run SQL. Grant access only to people who should be able to change data. See [Neon permissions](https://neon.com/docs/manage/user-permissions).
3. Open the Zorevi project, select the `testing` branch, then use **Tables** to browse rows or **SQL Editor** to query them.

The branch selector matters: use the same branch as the backend connection to see the rows the app writes.

## Run the backend from a clone

1. Clone the repository and make sure you have Java 17 and Maven installed.
2. If `backend/.env` already exists, keep it and do not overwrite it. For a fresh clone without that file, copy the backend template to the ignored local env file:

   ```powershell
   Copy-Item backend/.env.example backend/.env
   ```

3. Open `backend/.env` and replace `REPLACE_WITH_NEON_PASSWORD` with the password for the `neondb_owner` role. The owner can get the connection details in Neon Console by clicking **Connect** and selecting the `testing` branch, the `Zorevi` database, and the role. Keep this password private; do not commit `backend/.env` or put the password in source code.
4. Start the app from the backend directory:

   ```powershell
   cd backend
   mvn spring-boot:run
   ```

The app imports `backend/.env` automatically and uses the dev profile by default. To use another profile, set `SPRING_PROFILES_ACTIVE` in `backend/.env` (for example, `prod` in a production deployment).

The application runs Flyway migrations and Hibernate schema updates against the configured database on startup. Keep local development pointed at the `testing` branch. Do not point it at production unless that is explicitly intended.
