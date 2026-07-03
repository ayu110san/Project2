import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { projects, members, tasks, comments } from "@/db/schema";
import { eq, desc, asc, count, sql } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type");
  const projectId = req.nextUrl.searchParams.get("projectId");
  const taskId = req.nextUrl.searchParams.get("taskId");

  if (type === "projects") {
    const rows = await db.select().from(projects).orderBy(desc(projects.createdAt));
    return NextResponse.json(rows);
  }

  if (type === "members") {
    const rows = await db.select().from(members).orderBy(desc(members.createdAt));
    return NextResponse.json(rows);
  }

  if (type === "tasks" && projectId) {
    const rows = await db
      .select({
        id: tasks.id, projectId: tasks.projectId, title: tasks.title,
        description: tasks.description, status: tasks.status, priority: tasks.priority,
        assigneeId: tasks.assigneeId, assigneeName: members.name,
        sortOrder: tasks.sortOrder, startDate: tasks.startDate, dueDate: tasks.dueDate,
        createdAt: tasks.createdAt, updatedAt: tasks.updatedAt,
      })
      .from(tasks)
      .leftJoin(members, eq(tasks.assigneeId, members.id))
      .where(eq(tasks.projectId, projectId))
      .orderBy(asc(tasks.sortOrder));
    return NextResponse.json(rows);
  }

  if (type === "comments" && taskId) {
    const rows = await db
      .select({
        id: comments.id, taskId: comments.taskId, authorId: comments.authorId,
        authorName: members.name, body: comments.body, createdAt: comments.createdAt,
      })
      .from(comments)
      .leftJoin(members, eq(comments.authorId, members.id))
      .where(eq(comments.taskId, taskId))
      .orderBy(asc(comments.createdAt));
    return NextResponse.json(rows);
  }

  if (type === "analytics" && projectId) {
    const statusCounts = await db.select({ status: tasks.status, count: count() })
      .from(tasks).where(eq(tasks.projectId, projectId)).groupBy(tasks.status);
    const priorityCounts = await db.select({ priority: tasks.priority, count: count() })
      .from(tasks).where(eq(tasks.projectId, projectId)).groupBy(tasks.priority);
    const [totalRow] = await db.select({ total: count() }).from(tasks).where(eq(tasks.projectId, projectId));
    const [commentRow] = await db.select({ total: count() }).from(comments)
      .innerJoin(tasks, eq(comments.taskId, tasks.id)).where(eq(tasks.projectId, projectId));
    const assigneeCounts = await db
      .select({ assigneeName: sql<string>`COALESCE(${members.name}, 'Unassigned')`, count: count() })
      .from(tasks).leftJoin(members, eq(tasks.assigneeId, members.id))
      .where(eq(tasks.projectId, projectId)).groupBy(members.name);
    return NextResponse.json({
      totalTasks: totalRow?.total ?? 0, totalComments: commentRow?.total ?? 0,
      byStatus: statusCounts, byPriority: priorityCounts, byAssignee: assigneeCounts,
    });
  }

  return NextResponse.json({ error: "Invalid type" }, { status: 400 });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { type } = body;

  if (type === "project") {
    const [row] = await db.insert(projects).values({
      name: body.name, description: body.description ?? "", color: body.color ?? "#3b82f6",
    }).returning();
    return NextResponse.json(row, { status: 201 });
  }

  if (type === "member") {
    const [row] = await db.insert(members).values({
      name: body.name, email: body.email, role: body.role ?? "member", avatar: "",
    }).returning();
    return NextResponse.json(row, { status: 201 });
  }

  if (type === "task") {
    const [row] = await db.insert(tasks).values({
      projectId: body.projectId, title: body.title, description: body.description ?? "",
      status: body.status ?? "backlog", priority: body.priority ?? "medium",
      assigneeId: body.assigneeId || null,
      startDate: body.startDate ? new Date(body.startDate) : null,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
    }).returning();
    return NextResponse.json(row, { status: 201 });
  }

  if (type === "comment") {
    const [row] = await db.insert(comments).values({
      taskId: body.taskId, authorId: body.authorId, body: body.body,
    }).returning();
    return NextResponse.json(row, { status: 201 });
  }

  if (type === "seed") {
    const [priya] = await db.insert(members).values({ name: "Priya Sharma", email: "priya@example.com", role: "lead", avatar: "" }).returning();
    const [arjun] = await db.insert(members).values({ name: "Arjun Patel", email: "arjun@example.com", role: "developer", avatar: "" }).returning();
    const [neha] = await db.insert(members).values({ name: "Neha Verma", email: "neha@example.com", role: "designer", avatar: "" }).returning();
    const [project] = await db.insert(projects).values({
      name: "Website Redesign", description: "Redesign the company website with modern look.", color: "#6366f1",
    }).returning();
    const demoTasks = [
      { title: "Define project scope", status: "done" as const, priority: "high" as const, assigneeId: priya.id, startDate: new Date("2025-01-05"), dueDate: new Date("2025-01-10") },
      { title: "Create wireframes", status: "done" as const, priority: "high" as const, assigneeId: neha.id, startDate: new Date("2025-01-10"), dueDate: new Date("2025-01-20") },
      { title: "Design homepage mockup", status: "review" as const, priority: "medium" as const, assigneeId: neha.id, startDate: new Date("2025-01-18"), dueDate: new Date("2025-01-28") },
      { title: "Set up repository", status: "done" as const, priority: "medium" as const, assigneeId: arjun.id, startDate: new Date("2025-01-08"), dueDate: new Date("2025-01-09") },
      { title: "Build navigation", status: "in_progress" as const, priority: "high" as const, assigneeId: arjun.id, startDate: new Date("2025-01-22"), dueDate: new Date("2025-02-01") },
      { title: "Responsive layout", status: "in_progress" as const, priority: "medium" as const, assigneeId: arjun.id, startDate: new Date("2025-01-25"), dueDate: new Date("2025-02-08") },
      { title: "Write about page", status: "todo" as const, priority: "low" as const, assigneeId: priya.id, startDate: new Date("2025-02-01"), dueDate: new Date("2025-02-10") },
      { title: "Analytics tracking", status: "backlog" as const, priority: "low" as const, assigneeId: null, startDate: new Date("2025-02-10"), dueDate: new Date("2025-02-15") },
      { title: "QA and bug fixes", status: "todo" as const, priority: "high" as const, assigneeId: priya.id, startDate: new Date("2025-02-15"), dueDate: new Date("2025-02-25") },
    ];
    for (const t of demoTasks) {
      await db.insert(tasks).values({ ...t, projectId: project.id, sortOrder: 0 });
    }
    return NextResponse.json({ ok: true, projectId: project.id });
  }

  return NextResponse.json({ error: "Invalid type" }, { status: 400 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  if (body.type === "task") {
    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    if (body.title !== undefined) updateData.title = body.title;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.priority !== undefined) updateData.priority = body.priority;
    if (body.assigneeId !== undefined) updateData.assigneeId = body.assigneeId || null;
    if (body.startDate !== undefined) updateData.startDate = body.startDate ? new Date(body.startDate) : null;
    if (body.dueDate !== undefined) updateData.dueDate = body.dueDate ? new Date(body.dueDate) : null;
    const [row] = await db.update(tasks).set(updateData).where(eq(tasks.id, body.id)).returning();
    return NextResponse.json(row);
  }
  return NextResponse.json({ error: "Invalid type" }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const body = await req.json();
  if (body.type === "project") {
    await db.delete(projects).where(eq(projects.id, body.id));
    return NextResponse.json({ ok: true });
  }
  if (body.type === "task") {
    await db.delete(tasks).where(eq(tasks.id, body.id));
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Invalid type" }, { status: 400 });
}
