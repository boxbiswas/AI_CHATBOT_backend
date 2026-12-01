# Dialog — Backend API & Real-Time AI Server

Backend server for **Dialog**, a real-time multi-category AI chatbot built with **Node.js**, **Express 5**, **MongoDB + Mongoose**, **Socket.io**, **Zod**, and **Gemini / OpenAI** integrations.

> **Interactive Mermaid Diagrams:** When viewing on GitHub, hover any Mermaid diagram and use the top-right **zoom in / zoom out / pan / reset** controls to explore the flows in detail.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Technology Stack](#technology-stack)
- [Folder Structure](#folder-structure)
- [Installation Instructions](#installation-instructions)
- [Environment Variable Configuration](#environment-variable-configuration)
- [Architecture & Request Flow (Mermaid)](#architecture--request-flow-mermaid)
- [Database Schemas (Mermaid ER + Indexes)](#database-schemas-mermaid-er--indexes)
- [AI Category & Domain Behavior](#ai-category--domain-behavior)
- [REST API Endpoints](#rest-api-endpoints)
- [Socket.io Real-Time Events](#socketio-real-time-events)
- [Deployment Instructions (Render / Railway + MongoDB Atlas)](#deployment-instructions-render--railway--mongodb-atlas)

---

## Project Overview

The backend powers:
- **JWT Authentication** (dual `httpOnly` cookie + `Bearer` token support, bcrypt password hashing, strict anti-spam Zod + Mongoose validation).
- **User Personalization** (profile display name, profile picture URL, persistent `assistantName`, and Light/Dark `themePreference`).
- **Conversation & History Management** (user-scoped CRUD, automatic title generation, cascade deletes).
- **Category-Routed AI Engine**:
  - `GENERAL` with 7 selectable response styles (`CASUAL`, `PROFESSIONAL`, `CREATIVE`, `INFORMATIVE`, `FRIENDLY`, `CONCISE`, `DETAILED`).
  - `SPORTS` and `FINANCE` locked to `INFORMATIVE` with backend-enforced domain validation and fixed rejection messages.
- **Real-Time Socket.io Messaging** (authenticated handshake, room isolation, typing indicators, generation cancellation via `chat:stop`, and MongoDB persistence).
- **AI Response Feedback** (`UP` / `DOWN` ratings and optional written comments, one active record per user per AI message).

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Runtime & Framework | Node.js (ESM), Express `^5.3.0` |
| Database & ODM | MongoDB Atlas, Mongoose `^9.11.4` |
| Real-Time Engine | Socket.io `^4.8.4` |
| AI SDKs | `@google/genai` (Gemini), `openai` (OpenAI / Compatible) |
| Validation & Security | Zod `^4.6.7`, bcrypt, jsonwebtoken, cors, express-rate-limit, cookie-parser |

---

## Folder Structure

```text
backend/
├── app.js                     # Express + HTTP + Socket.io server entry point
├── config/
│   ├── config.js              # MongoDB Atlas connection & readyState helper
│   └── env.js                 # Strict .env loader (no hardcoded secret fallbacks)
├── controllers/               # auth, profile, settings, conversation, feedback
├── middlewares/               # JWT auth, Zod validation, rate limits, global errors
├── models/                    # User, Conversation, Message, ResponseFeedback
├── routes/                    # health, auth, profile, settings, preferences, conversations, feedback
├── services/                  # aiProvider, aiChatService, domainGuard, promptBuilder, conversationService
├── sockets/                   # Socket.io server setup, JWT handshake, chat:* handlers
├── utils/                     # AppError, constants, token, title generator, validationRules
└── validators/                # Zod schemas for auth, settings, conversations, feedback
```

---

## Installation Instructions

```bash
# 1. Navigate to the backend directory
cd backend

# 2. Install dependencies
npm install

# 3. Create your .env file (see placeholders below)
# Windows PowerShell:
New-Item -Path .env -ItemType File

# 4. Run in development mode (nodemon)
npm run dev

# 5. Or run in production mode
npm start
```

Verify the server is running by opening `GET http://localhost:8000/health`.

---

## Environment Variable Configuration

Create a `.env` file in `backend/` with the following keys and replace the placeholders with your values:

```env
# ============================================================
# SERVER CONFIGURATION
# ============================================================
PORT=put_your_port_here
NODE_ENV=development/production
CLIENT_URL=put_your_frontend_url_here

# ============================================================
# DATABASE CONFIGURATION (MongoDB Atlas)
# ============================================================
MONGO_URI=put_your_mongodb_atlas_uri_here

# ============================================================
# AUTHENTICATION & SECURITY (JWT)
# ============================================================
JWT_SECRET=put_your_strong_jwt_secret_here
JWT_EXPIRES_IN=put_your_jwt_expiry_here

# ============================================================
# AI PROVIDER CONFIGURATION
# ============================================================
AI_PROVIDER=put_your_ai_provider_here
GEMINI_API_KEY=put_your_gemini_api_key_here
GEMINI_MODEL=put_your_gemini_model_here

OPENAI_API_KEY=put_your_openai_api_key_here
OPENAI_BASE_URL=put_your_openai_compatible_base_url_here
OPENAI_MODEL=put_your_openai_model_here

# Optional generic aliases (used if provider-specific keys above are unset)
AI_API_KEY=put_your_ai_api_key_here
AI_API_BASE_URL=put_your_ai_api_base_url_here
AI_MODEL=put_your_ai_model_name_here
```

---

## Architecture & Request Flow (Mermaid)

```mermaid
flowchart TD
    A["Client Socket / REST Request"] --> B{"Valid JWT?"}
    B -- No --> C["401 Unauthorized / connect_error"]
    B -- Yes --> D["Verify Conversation Ownership"]
    D -- Not Owner --> E["403 Forbidden"]
    D -- Owner / New Chat --> F["Save User Message in MongoDB"]
    F --> G["Emit chat:message (USER) & chat:typing (true)"]
    G --> H["Load User.assistantName & History from MongoDB"]
    H --> I{"Model Category?"}
    I -- GENERAL --> J["Build General Prompt + Selected Style"]
    I -- SPORTS --> K{"Sports Domain Guard"}
    I -- FINANCE --> L{"Finance Domain Guard"}
    K -- Off-Topic --> M["Fixed Reply: I can only assist with sports-related questions."]
    K -- On-Topic --> N["Build Sports Prompt (INFORMATIVE)"]
    L -- Off-Topic --> O["Fixed Reply: I can only assist with finance-related questions."]
    L -- On-Topic --> P["Build Finance Prompt (INFORMATIVE)"]
    J --> Q["Call AI Provider (Gemini / OpenAI)"]
    N --> Q
    P --> Q
    M --> R["Save AI Message in MongoDB"]
    O --> R
    Q --> R
    R --> S["Emit chat:typing (false) & chat:message (ASSISTANT)"]
```

---

## Database Schemas (Mermaid ER + Indexes)

```mermaid
erDiagram
    USER ||--o{ CONVERSATION : owns
    USER ||--o{ MESSAGE : sends
    USER ||--o{ RESPONSE_FEEDBACK : submits
    CONVERSATION ||--o{ MESSAGE : contains
    MESSAGE ||--o{ RESPONSE_FEEDBACK : receives

    USER {
        ObjectId _id
        string name
        string email
        string passwordHash
        string profilePictureUrl
        string assistantName
        string themePreference
        date createdAt
        date updatedAt
    }

    CONVERSATION {
        ObjectId _id
        ObjectId userId
        string title
        string modelCategory
        string chatStyle
        date createdAt
        date updatedAt
    }

    MESSAGE {
        ObjectId _id
        ObjectId conversationId
        ObjectId userId
        string role
        string content
        string status
        date createdAt
    }

    RESPONSE_FEEDBACK {
        ObjectId _id
        ObjectId messageId
        ObjectId userId
        string rating
        string comment
        date createdAt
        date updatedAt
    }
```

### Indexes
- `User`: `{ email: 1 }` (`unique: true`)
- `Conversation`: `{ userId: 1 }`, `{ updatedAt: -1 }`, `{ userId: 1, updatedAt: -1 }`
- `Message`: `{ conversationId: 1 }`, `{ createdAt: 1 }`, `{ conversationId: 1, createdAt: 1 }`
- `ResponseFeedback`: `{ messageId: 1, userId: 1 }` (`unique: true`)

---

## AI Category & Domain Behavior

```mermaid
flowchart LR
    M["Incoming Message"] --> C{"modelCategory"}
    C -- GENERAL --> G["7 Styles: Casual, Professional, Creative, Informative, Friendly, Concise, Detailed"]
    C -- SPORTS --> S["Style locked to INFORMATIVE"]
    C -- FINANCE --> F["Style locked to INFORMATIVE"]
    S --> SV{"Sports Domain Check"}
    SV -- Pass --> SA["Informative Sports Answer"]
    SV -- Fail --> SR["I can only assist with sports-related questions."]
    F --> FV{"Finance Domain Check"}
    FV -- Pass --> FA["Informative Finance Answer"]
    FV -- Fail --> FR["I can only assist with finance-related questions."]
```

- **Sports & Finance Enforcement:** Enforced in Mongoose (`pre('validate')`), Zod validators, and backend `domainGuard.js` (deterministic keyword/off-topic filter + Stage-2 AI classifier for ambiguous prompts), never only in the React UI.
- **Chatbot Display Name:** Changing `assistantName` in Settings updates `User.assistantName` in MongoDB; `chatSocket.js` reads the latest `assistantName` on every message so existing and new chats remember the updated name without changing the underlying AI model.

---

## REST API Endpoints

All protected endpoints require a valid JWT via `httpOnly` cookie (`token`) or `Authorization: Bearer <token>`.

### Health
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Server status, uptime, and MongoDB connection state |

### Authentication
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Register new user (strict anti-spam name & email validation) |
| `POST` | `/auth/login` | Public | Authenticate credentials, return JWT + set `httpOnly` cookie |
| `GET` | `/auth/me` | Protected | Return current authenticated user |
| `POST` | `/auth/logout` | Public | Clear session cookie |

### Profile & Preferences
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/profile` | Protected | Fetch user profile and account metadata |
| `PATCH` | `/profile` | Protected | Update `name` and/or `profilePictureUrl` |
| `GET` | `/settings` | Protected | Fetch saved `assistantName` and preferences |
| `PATCH` | `/settings/assistant-name` | Protected | Update only the chatbot display name |
| `PATCH` | `/preferences/theme` | Protected | Save `themePreference` (`LIGHT` or `DARK`) |

### Conversations & Feedback
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/conversations` | Protected | Create conversation with `modelCategory` and `chatStyle` |
| `GET` | `/conversations` | Protected | List authenticated user's conversations (`updatedAt: -1`) |
| `GET` | `/conversations/:id` | Protected | Get single owned conversation (`403` if not owner) |
| `PATCH` | `/conversations/:id` | Protected | Update title, category, or style (`SPORTS`/`FINANCE` locked) |
| `DELETE` | `/conversations/:id` | Protected | Delete owned conversation, its messages, and feedback |
| `GET` | `/conversations/:id/messages` | Protected | Get chronological messages with saved user feedback |
| `POST` | `/feedback/:messageId` | Protected | Submit initial `UP`/`DOWN` rating + optional comment (`409` on duplicate) |
| `PATCH` | `/feedback/:messageId` | Protected | Update existing rating and/or comment |
| `GET` | `/feedback/:messageId` | Protected | Fetch user's feedback for an AI message |

---

## Socket.io Real-Time Events

Handshake requires JWT in `socket.handshake.auth.token`, `Authorization` header, or cookie.

| Event | Direction | Purpose |
| --- | --- | --- |
| `chat:join` | Client → Server | Verify ownership and join room `conv:<conversationId>` |
| `chat:send` | Client → Server | Persist user prompt, run AI category routing, emit reply |
| `chat:stop` | Client → Server | Abort active AI generation for a conversation |
| `chat:typing` | Server → Client | Emit `{ conversationId, isTyping: true \| false }` |
| `chat:message` | Server → Client | Deliver `{ conversation, message }` in real time |
| `chat:error` | Server → Client | Deliver structured `{ conversationId, message, statusCode, stopped }` |

---

## Deployment Instructions (Render / Railway + MongoDB Atlas)

1. **MongoDB Atlas:**
   - Create a cluster, add a Database User in **Database Access**, and whitelist your host IPs (or `0.0.0.0/0` for dynamic PaaS IPs) in **Network Access**.
   - Copy the SRV connection string into `MONGO_URI`.
2. **Backend (Render / Railway):**
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Add all environment variables from [Environment Variable Configuration](#environment-variable-configuration), setting:
     - `NODE_ENV=production`
     - `CLIENT_URL=put_your_deployed_frontend_url_here` (supports comma-separated origins if needed)
     - `JWT_SECRET=put_your_strong_jwt_secret_here`
     - `AI_PROVIDER` (`gemini` or `openai`), your API key, and your chosen model ID.
3. Verify deployment by visiting `https://your-backend-domain/health`.
