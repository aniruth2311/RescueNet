# RescueNet

### AI-Powered Disaster Management and Emergency Response Platform

RescueNet is a full-stack disaster management platform designed to support disaster reporting, incident tracking, rescue-team coordination, resource management, shelter monitoring, AI-assisted analysis, chatbot interaction, and disaster-scenario simulation.

The project brings operational information into a role-based application for users, administrators, and rescue teams. Its database schema also includes support for incident history, notifications, AI prediction records, and simulation timelines.

\---

## Table of Contents

* [Project Overview](#project-overview)
* [Objectives](#objectives)
* [Key Modules](#key-modules)
* [User Roles](#user-roles)
* [Technology Stack](#technology-stack)
* [System Architecture](#system-architecture)
* [Repository Structure](#repository-structure)
* [Database Design](#database-design)
* [Getting Started](#getting-started)
* [Configuration](#configuration)
* [Running the Application](#running-the-application)
* [API Documentation](#api-documentation)
* [Testing](#testing)
* [Security Considerations](#security-considerations)
* [Troubleshooting](#troubleshooting)
* [Future Scope](#future-scope)
* [License](#license)

\---

## Project Overview

Disasters and large-scale emergencies require timely information, coordinated response teams, and effective allocation of limited resources. Information spread across disconnected channels can make it difficult to understand incident status, identify response priorities, and coordinate field operations.

RescueNet is intended to provide a centralized digital platform for these activities. It combines a React-based user interface, a FastAPI backend, and a MySQL relational database. The platform's data model covers incidents, rescue missions, teams, resources, shelters, notifications, AI prediction records, chatbot conversations, and simulation scenarios.

The application is organized around three roles:

* **USER** — for people using the platform to access user-facing disaster-management features.
* **ADMIN** — for administrative and coordination functions.
* **RESCUE\_TEAM** — for rescue-team operational workflows.

The exact permissions and available screens are controlled by the application implementation.

## Objectives

* Provide a central place to report and track disaster incidents.
* Organize incidents by disaster type, severity, and operational status.
* Support coordination between administrators and rescue teams.
* Maintain records of rescue missions, team assignments, and mission updates.
* Track resources and their allocations to missions.
* Maintain shelter locations, capacity, and status information.
* Store AI prediction inputs and results for supported prediction workflows.
* Provide chatbot conversation and message history.
* Support configurable disaster simulations and their event timelines.
* Maintain operational history and user notifications.

## Key Modules

The following modules are represented in the project structure and database schema. The exact live functionality of each screen depends on the current application implementation.

### 1\. User and Access Management

The database includes user accounts, profile information, roles, account statuses, refresh-token records, and audit logs. The supported role values in the schema are `USER`, `ADMIN`, and `RESCUE\_TEAM`.

### 2\. Disaster and Incident Management

Incident records include a disaster type, title, description, severity, status, location coordinates, location description, and simulation indicator. Related tables support uploaded incident media, incident updates, and incident status history.

Severity values defined in the schema:

* `LOW`
* `MEDIUM`
* `HIGH`
* `CRITICAL`

Incident status values defined in the schema:

* `REPORTED`
* `UNDER\_REVIEW`
* `VERIFIED`
* `IN\_PROGRESS`
* `RESOLVED`
* `REJECTED`

### 3\. Rescue-Team and Mission Coordination

The database models rescue teams, team members, rescue missions, and mission updates. Mission records can be associated with an incident and, where assigned, a rescue team. Mission priority and lifecycle status are stored in the database.

### 4\. Resource Management

Resources include a name, type, total quantity, available quantity, unit, location, and availability status. Resource allocations associate quantities with rescue missions and retain allocation and return timestamps.

### 5\. Shelter Management

Shelter records include names, addresses, geographic coordinates, total capacity, available capacity, contact information, and status. Shelter updates provide a history of capacity and status changes.

### 6\. AI Prediction Records

The `ai\_predictions` table stores the model name, prediction type, predicted risk level, confidence, input data, prediction result, and optional links to an incident or simulation scenario.

This documents the prediction-record structure; it does not imply that every prediction type or model is enabled in every deployment.

### 7\. Chatbot

The database stores chatbot conversations and their messages, distinguishing messages from `USER` and `BOT` senders.

### 8\. Disaster Simulation

Simulation scenarios support disaster type, geographical area, intensity, estimated affected population, duration, weather conditions, configuration, and lifecycle status. Simulation events and snapshots provide a structure for recording event timelines and scenario state.

### 9\. Notifications, Audit Logs, and History

The schema includes user notifications, audit logs, incident status history, incident updates, mission updates, and shelter updates to support operational traceability.

\---

## User Roles

|Role|Description|
|-|-|
|`USER`|Standard platform user|
|`ADMIN`|Administrative user|
|`RESCUE\_TEAM`|Rescue-team user|

Role values are defined in the database. Refer to the application's route guards and backend authorization logic for the precise permissions available to each role.

\---

## Technology Stack

### Frontend

|Technology|Purpose|
|-|-|
|React 19|Component-based user interface|
|Vite|Frontend development server and build tooling|
|React Router|Client-side routing|
|Tailwind CSS|Utility-first styling|
|Three.js|3D rendering|
|React Three Fiber|React renderer for Three.js|
|React Three Drei|Helpers and abstractions for 3D scenes|
|Leaflet|Interactive maps|
|React Leaflet|React components for Leaflet maps|
|Recharts|Data visualization and charts|
|Axios|HTTP requests|
|Lucide React|Interface icons|

### Backend

|Technology|Purpose|
|-|-|
|Python|Backend programming language|
|FastAPI|API framework|
|Uvicorn|ASGI server|
|SQLAlchemy|Database ORM and SQL toolkit|
|PyMySQL|MySQL database driver|
|Alembic|Database migration tooling|
|Pydantic|Data validation and settings|
|Python-JOSE|JWT-related token utilities|
|Argon2|Password-hashing library|
|Cryptography|Cryptographic support|
|python-dotenv|Environment-variable loading|

### Database

* MySQL
* SQL schema maintained in `database/schema.sql`
* Database name specified by the schema: `rescuenet\_db`

\---

## System Architecture

RescueNet uses a frontend/backend/database architecture.

```mermaid
flowchart TD
    U\[Platform Users]
    FE\[React + Vite Frontend]
    API\[FastAPI Backend]
    AUTH\[Authentication and Authorization]
    APP\[Application Modules]
    AI\[AI Module]
    DB\[(MySQL Database)]
    FILES\[Uploaded Media]

    U --> FE
    FE --> API
    API --> AUTH
    AUTH --> APP
    APP --> AI
    APP --> DB
    APP --> FILES
    AI --> DB
```

**Frontend:** presents the application interface and communicates with backend APIs.

**Backend:** handles API requests, application logic, authentication-related functionality, data validation, and database operations.

**Database:** stores accounts, incidents, rescue operations, resources, shelters, AI prediction records, chatbot data, and simulation information.

**File storage:** the backend contains an `uploads` directory for uploaded content. Configure persistent storage appropriately for production deployments.

\---

## Repository Structure

The repository is organized into separate frontend, backend, and database areas.

```text
RescueNet/
├── backend/
│   ├── alembic/
│   ├── app/
│   │   └── ai/
│   ├── uploads/
│   ├── main.py
│   ├── requirements.txt
│   ├── alembic.ini
│   ├── create\_admin.py
│   └── test\_\*.py
│
├── database/
│   └── schema.sql
│
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

Virtual environments, dependency caches, and generated files are local development artifacts and should not be committed to the repository.

\---

## Database Design

The SQL schema defines **25 tables**.

|#|Table|Responsibility|
|-:|-|-|
|1|`users`|User accounts, roles, and account status|
|2|`user\_profiles`|Additional user profile and emergency-contact details|
|3|`refresh\_tokens`|Refresh-token records and revocation metadata|
|4|`audit\_logs`|Records administrative or application actions|
|5|`disaster\_types`|Disaster categories|
|6|`incidents`|Reported disaster incidents|
|7|`incident\_media`|Media associated with incidents|
|8|`incident\_updates`|Updates associated with incidents|
|9|`disaster\_zones`|Geographic disaster-zone and risk information|
|10|`rescue\_teams`|Rescue-team records|
|11|`team\_members`|Users associated with rescue teams|
|12|`rescue\_missions`|Rescue mission assignments and status|
|13|`mission\_updates`|Mission progress updates|
|14|`resources`|Resource inventory and availability|
|15|`resource\_allocations`|Resources allocated to missions|
|16|`shelters`|Shelter locations and capacity|
|17|`notifications`|Notifications for users|
|18|`ai\_predictions`|Stored AI prediction inputs and results|
|19|`chatbot\_conversations`|Chatbot conversation records|
|20|`chatbot\_messages`|Messages within chatbot conversations|
|21|`simulation\_scenarios`|Disaster simulation configurations|
|22|`simulation\_events`|Events within simulation scenarios|
|23|`incident\_status\_history`|Historical incident status changes|
|24|`shelter\_updates`|Shelter capacity and status updates|
|25|`simulation\_snapshots`|Time-based simulation state snapshots|

### Initial disaster categories

The schema inserts the following disaster types:

* Flood
* Earthquake
* Cyclone
* Wildfire
* Landslide
* Industrial Accident
* Building Collapse

### Database setup

The schema begins by selecting the `rescuenet\_db` database. Create the database before importing the schema if it does not already exist.

Example using the MySQL command-line client:

```sql
CREATE DATABASE IF NOT EXISTS rescuenet\_db;
```

Import the schema from the repository root:

```powershell
mysql -u root -p rescuenet\_db < .\\database\\schema.sql
```

Use the appropriate MySQL username for your local environment.

\---

## Getting Started

### Prerequisites

Install and configure the following before running the project:

* Python
* Node.js and npm
* MySQL Server
* Git

Use versions compatible with the dependency files in this repository.

### 1\. Clone the repository

```powershell
git clone <YOUR\_REPOSITORY\_URL>
cd RescueNet
```

Replace `<YOUR\_REPOSITORY\_URL>` with the Git repository URL.

### 2\. Set up the database

1. Start MySQL Server.
2. Create the database named `rescuenet\_db`.
3. Import `database/schema.sql`.
4. Confirm that the schema tables were created successfully.

### 3\. Configure the backend

Move into the backend directory:

```powershell
cd backend
```

Create and activate a virtual environment if you do not already have one:

```powershell
python -m venv venv
.\\venv\\Scripts\\Activate.ps1
```

Install the Python dependencies:

```powershell
pip install -r requirements.txt
```

Configure the backend environment using the variable names expected by the application's settings and database configuration. Keep credentials and secret keys private. Do not commit `.env` files containing secrets.

Return to the repository root when finished:

```powershell
cd ..
```

### 4\. Configure the frontend

Move into the frontend directory:

```powershell
cd frontend
```

Install the dependencies:

```powershell
npm install
```

Configure any frontend environment values required by the application, such as the backend API base URL. Use the variable names expected by the frontend source code. Do not place private server credentials in frontend environment variables.

Return to the repository root:

```powershell
cd ..
```

\---

## Running the Application

Run the backend and frontend in separate PowerShell terminals.

### Terminal 1 — Backend

```powershell
cd .\\backend
.\\venv\\Scripts\\Activate.ps1
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### Terminal 2 — Frontend

```powershell
cd .\\frontend
npm run dev
```

Open the local frontend address printed by Vite in the terminal. The default Vite development address is commonly `http://localhost:5173`, unless the project configuration selects another port.

The frontend must be configured to communicate with the backend API address used by the running backend.

\---

## API Documentation

FastAPI can provide interactive API documentation when enabled by the application configuration.

When available, open:

* Swagger UI: `http://127.0.0.1:8000/docs`
* ReDoc: `http://127.0.0.1:8000/redoc`

These pages display the API routes and request/response schemas exposed by the running backend. Use the live documentation as the source of truth for endpoint paths and payloads.

\---

## Testing

The backend repository includes test modules for areas such as:

* AI module behavior
* Chatbot service
* Incident classification
* Risk prediction
* Severity prediction
* Application models
* Security
* Live HTTP classifier, risk, and severity checks

Run the backend tests from the backend directory:

```powershell
cd backend
pytest
```

If `pytest` is not installed in the active environment, install the test tooling required by the project's test setup before running the suite.

For the frontend, the available scripts include:

```powershell
cd frontend
npm run lint
npm run build
```

* `npm run lint` runs ESLint.
* `npm run build` creates a production frontend build.

A successful build or test run should be verified in the local environment before publishing a release.

\---

## Security Considerations

* Keep database passwords, API keys, JWT secrets, and other credentials out of Git.
* Do not commit `.env` files containing real secrets.
* Use strong, unique secrets in deployed environments.
* Use HTTPS for production traffic.
* Apply role-based authorization on the backend; frontend route protection alone is not sufficient.
* Validate uploaded files and restrict permitted file types and sizes.
* Store production uploads in persistent storage with appropriate access controls.
* Use least-privilege database credentials for deployment.
* Review audit logs and account status changes as part of operational administration.
* Do not use simulated data as real emergency information.

\---

## Troubleshooting

### Backend cannot connect to MySQL

* Confirm that MySQL Server is running.
* Confirm that `rescuenet\_db` exists.
* Check the backend database configuration.
* Verify the database username and password locally without sharing them.
* Confirm that the schema has been imported.

### Frontend cannot reach the backend

* Confirm that the backend server is running.
* Check the frontend API base URL configuration.
* Check browser developer tools and backend terminal output for request errors.
* Verify backend CORS configuration for the frontend development origin.

### Python dependency or import errors

* Activate the intended virtual environment.
* Install dependencies from `backend/requirements.txt`.
* Confirm that the terminal is running from the correct directory.

### Frontend dependency or build errors

* Run `npm install` from the `frontend` directory.
* Check the installed Node.js version against the project tooling requirements.
* Review the complete error output from `npm run build` or `npm run lint`.

\---

## Future Scope

Potential areas for future development include:

* Additional real-time emergency data integrations.
* More advanced geographic risk visualization.
* Expanded AI-assisted incident and risk analysis.
* Improved simulation scenarios and analytics.
* Additional operational reporting and monitoring.
* Production-grade deployment, backup, and observability workflows.

These are possible extensions and should not be interpreted as claims that the features are already implemented.

\---

## License

No license has been specified in this repository's documentation. Unless a license is added, all rights remain with the copyright holder and reuse is not automatically granted.

\---

## Project

**RescueNet — AI-Powered Disaster Management and Emergency Response Platform**

For project information, implementation details, or collaboration, contact the repository owner through the contact information provided on their GitHub profile.

