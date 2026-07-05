# ProjectFlow - Project Management Tool

A fullstack project management app with Kanban boards, Gantt charts, team collaboration, and analytics.

## Tech Stack

- Next.js 16 (App Router)
- PostgreSQL + Drizzle ORM
- Tailwind CSS
- TypeScript

## Features

- Kanban board with drag-and-drop
- Gantt chart for project timelines
- Team member management
- Task comments for collaboration
- Project analytics and reporting

## Quick Start

```bash
# Install dependencies
npm install

# Set up database
echo "DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db" > .env

# Push schema to database
npx drizzle-kit push

# Start development server
npm run dev
```

Open http://localhost:3000 and click "Load Demo Data" to get started.

## Project Structure

```
src/
  app/
    api/
      data/route.ts    # All API endpoints
      health/route.ts  # Health check
    page.tsx           # Main app (all components)
    layout.tsx         # Root layout
    globals.css        # Styles
  db/
    index.ts           # Database connection
    schema.ts          # Database tables
  lib/
    index.ts           # Types and API helpers
```

## Database Tables

- **projects** - Project name, description, color
- **members** - Team members (name, email, role)
- **tasks** - Tasks with status, priority, assignee, dates
- **comments** - Task comments

## API Endpoints

All endpoints use `/api/data` with query params or body:

| Action | Method | Example |
|--------|--------|---------|
| List projects | GET | `?type=projects` |
| List members | GET | `?type=members` |
| List tasks | GET | `?type=tasks&projectId=xxx` |
| List comments | GET | `?type=comments&taskId=xxx` |
| Get analytics | GET | `?type=analytics&projectId=xxx` |
| Create project | POST | `{ type: "project", name: "..." }` |
| Create member | POST | `{ type: "member", name, email }` |
| Create task | POST | `{ type: "task", projectId, title }` |
| Create comment | POST | `{ type: "comment", taskId, authorId, body }` |
| Update task | PATCH | `{ type: "task", id, ...fields }` |
| Delete project | DELETE | `{ type: "project", id }` |
| Delete task | DELETE | `{ type: "task", id }` |
| Seed demo data | POST | `{ type: "seed" }` |

## Usage

1. **Projects** - Create/delete from sidebar
2. **Kanban** - Drag tasks between columns, click + to add
3. **Gantt** - Set start/due dates to see timeline
4. **Analytics** - View task distribution charts
5. **Team** - Add members, assign to tasks
6. **Comments** - Click task to open modal and add comments

## Scripts

```bash
npm run dev       # Development
npm run build     # Production build
npm run start     # Start production
npm run lint      # ESLint
npm run typecheck # TypeScript check
```

## License
This project is built for educational and demonstration purposes
