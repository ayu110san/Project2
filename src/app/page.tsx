"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Project, Member, Task, Comment, TaskStatus, TaskPriority,
  COLUMNS, STATUS_CONFIG, PRIORITY_CONFIG,
  fetchProjects, fetchMembers, fetchTasks, fetchComments, fetchAnalytics,
  createProject, deleteProject, createMember, createTask, updateTask, deleteTask,
  createComment, seedData,
} from "@/lib";

type View = "kanban" | "gantt" | "analytics" | "team";

// Sidebar Component
function Sidebar({
  projects, selectedId, onSelect, onCreate, onDelete, onSeed, view, onChangeView,
}: {
  projects: Project[]; selectedId: string | null; onSelect: (id: string) => void;
  onCreate: (name: string) => void; onDelete: (id: string) => void; onSeed: () => void;
  view: View; onChangeView: (v: View) => void;
}) {
  const [name, setName] = useState("");
  const [showForm, setShowForm] = useState(false);

  const navItems = [
    { key: "kanban" as View, label: "Kanban Board" },
    { key: "gantt" as View, label: "Gantt Chart" },
    { key: "analytics" as View, label: "Analytics" },
    { key: "team" as View, label: "Team" },
  ];

  return (
    <aside className="w-60 bg-gray-900 text-gray-100 flex flex-col h-full">
      <div className="px-4 py-4 border-b border-gray-800">
        <h1 className="text-lg font-bold">ProjectFlow</h1>
        <p className="text-xs text-gray-400">Project Management</p>
      </div>
      <nav className="px-3 py-3 border-b border-gray-800">
        <p className="text-xs uppercase text-gray-500 px-2 mb-2">Views</p>
        {navItems.map((item) => (
          <button key={item.key} onClick={() => onChangeView(item.key)}
            className={`w-full text-left px-3 py-2 rounded text-sm mb-0.5 ${view === item.key ? "bg-gray-700 text-white" : "text-gray-400 hover:bg-gray-800"}`}>
            {item.label}
          </button>
        ))}
      </nav>
      <div className="flex-1 overflow-auto px-3 py-3">
        <div className="flex items-center justify-between px-2 mb-2">
          <p className="text-xs uppercase text-gray-500">Projects</p>
          <button onClick={() => setShowForm(!showForm)} className="text-gray-400 hover:text-white text-lg">+</button>
        </div>
        {showForm && (
          <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) { onCreate(name.trim()); setName(""); setShowForm(false); } }} className="mb-2 px-1">
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Project name..."
              className="w-full px-2 py-1.5 text-sm bg-gray-800 border border-gray-700 rounded text-gray-100" autoFocus />
          </form>
        )}
        {projects.map((p) => (
          <div key={p.id} onClick={() => onSelect(p.id)}
            className={`group flex items-center gap-2 px-3 py-2 rounded text-sm cursor-pointer mb-0.5 ${selectedId === p.id ? "bg-gray-700 text-white" : "text-gray-400 hover:bg-gray-800"}`}>
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
            <span className="truncate flex-1">{p.name}</span>
            <button onClick={(e) => { e.stopPropagation(); if (confirm("Delete project?")) onDelete(p.id); }}
              className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400 text-xs">x</button>
          </div>
        ))}
      </div>
      <div className="px-3 py-3 border-t border-gray-800">
        <button onClick={onSeed} className="w-full px-3 py-2 text-sm bg-gray-800 hover:bg-gray-700 rounded text-gray-300">Load Demo Data</button>
      </div>
    </aside>
  );
}

// Kanban Board Component
function KanbanBoard({ tasks, members, projectId, onRefresh, onOpenTask }: {
  tasks: Task[]; members: Member[]; projectId: string; onRefresh: () => void; onOpenTask: (t: Task) => void;
}) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [addingTo, setAddingTo] = useState<TaskStatus | null>(null);
  const [newTitle, setNewTitle] = useState("");

  const handleDrop = async (status: TaskStatus) => {
    if (!draggedId) return;
    const task = tasks.find((t) => t.id === draggedId);
    if (task && task.status !== status) {
      await updateTask(draggedId, { status });
      onRefresh();
    }
    setDraggedId(null);
  };

  const handleAdd = async (status: TaskStatus) => {
    if (!newTitle.trim()) return;
    await createTask({ projectId, title: newTitle.trim(), status });
    setNewTitle(""); setAddingTo(null); onRefresh();
  };

  return (
    <div className="p-6 h-full">
      <div className="flex gap-4 h-full overflow-x-auto pb-4">
        {COLUMNS.map((status) => {
          const colTasks = tasks.filter((t) => t.status === status);
          const cfg = STATUS_CONFIG[status];
          return (
            <div key={status} className="flex-shrink-0 w-72 flex flex-col"
              onDragOver={(e) => e.preventDefault()} onDrop={() => handleDrop(status)}>
              <div className="flex items-center gap-2 mb-3 px-1">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cfg.color }} />
                <h3 className="text-sm font-semibold text-gray-700">{cfg.label}</h3>
                <span className="text-xs text-gray-400 bg-gray-100 px-1.5 rounded-full">{colTasks.length}</span>
                <div className="flex-1" />
                <button onClick={() => { setAddingTo(addingTo === status ? null : status); setNewTitle(""); }}
                  className="text-gray-400 hover:text-gray-600 text-lg">+</button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-2 min-h-[100px]">
                {addingTo === status && (
                  <div className="bg-white rounded-lg border border-indigo-200 p-3 shadow-sm">
                    <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Task title..." className="w-full text-sm border border-gray-200 rounded px-2 py-1.5" autoFocus
                      onKeyDown={(e) => { if (e.key === "Enter") handleAdd(status); if (e.key === "Escape") setAddingTo(null); }} />
                    <div className="flex gap-2 mt-2">
                      <button onClick={() => handleAdd(status)} className="px-3 py-1 text-xs bg-indigo-600 text-white rounded">Add</button>
                      <button onClick={() => setAddingTo(null)} className="px-3 py-1 text-xs text-gray-500">Cancel</button>
                    </div>
                  </div>
                )}
                {colTasks.map((task) => (
                  <div key={task.id} draggable onDragStart={() => setDraggedId(task.id)} onClick={() => onOpenTask(task)}
                    className={`bg-white rounded-lg border border-gray-200 p-3 shadow-sm cursor-pointer hover:shadow-md ${draggedId === task.id ? "opacity-50" : ""}`}>
                    <p className="text-sm font-medium text-gray-800 mb-2">{task.title}</p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: PRIORITY_CONFIG[task.priority].color }}>
                        {task.priority}
                      </span>
                      {task.assigneeName && (
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <span className="w-4 h-4 bg-gray-300 rounded-full inline-flex items-center justify-center text-[10px] font-bold text-white">
                            {task.assigneeName.charAt(0)}
                          </span>
                          {task.assigneeName.split(" ")[0]}
                        </span>
                      )}
                      {task.dueDate && <span className="text-xs text-gray-400 ml-auto">{new Date(task.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Gantt Chart Component
function GanttChart({ tasks }: { tasks: Task[] }) {
  const ganttTasks = useMemo(() => tasks.filter((t) => t.startDate && t.dueDate)
    .sort((a, b) => new Date(a.startDate!).getTime() - new Date(b.startDate!).getTime()), [tasks]);

  const { timelineStart, totalDays, weeks } = useMemo(() => {
    if (ganttTasks.length === 0) return { timelineStart: new Date(), totalDays: 30, weeks: [] as Date[] };
    const dates = ganttTasks.flatMap((t) => [new Date(t.startDate!), new Date(t.dueDate!)]);
    const min = new Date(Math.min(...dates.map((d) => d.getTime())));
    const max = new Date(Math.max(...dates.map((d) => d.getTime())));
    const start = new Date(min); start.setDate(start.getDate() - 3);
    const end = new Date(max); end.setDate(end.getDate() + 7);
    const total = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    const weekMarkers: Date[] = [];
    const cursor = new Date(start); cursor.setDate(cursor.getDate() - cursor.getDay());
    while (cursor <= end) { weekMarkers.push(new Date(cursor)); cursor.setDate(cursor.getDate() + 7); }
    return { timelineStart: start, totalDays: total, weeks: weekMarkers };
  }, [ganttTasks]);

  if (ganttTasks.length === 0) {
    return <div className="flex items-center justify-center h-64 text-gray-500"><p>No tasks with dates. Add start and due dates to see the Gantt chart.</p></div>;
  }

  const dayWidth = 28, rowHeight = 40, labelWidth = 200;
  const daysBetween = (a: Date, b: Date) => Math.ceil((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));

  return (
    <div className="p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">Project Timeline</h2>
      <div className="bg-white rounded-lg border border-gray-200 overflow-auto shadow-sm">
        <div style={{ minWidth: labelWidth + totalDays * dayWidth }}>
          <div className="flex border-b border-gray-200 sticky top-0 bg-white z-10">
            <div className="flex-shrink-0 px-4 py-3 font-medium text-sm text-gray-600 border-r border-gray-200" style={{ width: labelWidth }}>Task</div>
            <div className="relative" style={{ width: totalDays * dayWidth, height: 50 }}>
              {weeks.map((week, i) => {
                const offset = daysBetween(timelineStart, week);
                if (offset < 0) return null;
                return <div key={i} className="absolute top-0 text-xs text-gray-500 py-2 px-1 border-l border-gray-100" style={{ left: offset * dayWidth }}>
                  {week.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </div>;
              })}
            </div>
          </div>
          {ganttTasks.map((task) => {
            const start = new Date(task.startDate!), end = new Date(task.dueDate!);
            const offset = daysBetween(timelineStart, start), duration = Math.max(daysBetween(start, end), 1);
            return (
              <div key={task.id} className="flex border-b border-gray-50 hover:bg-gray-50">
                <div className="flex-shrink-0 px-4 flex items-center border-r border-gray-100 gap-2" style={{ width: labelWidth, height: rowHeight }}>
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: STATUS_CONFIG[task.status].color }} />
                  <span className="text-sm text-gray-700 truncate">{task.title}</span>
                </div>
                <div className="relative" style={{ width: totalDays * dayWidth, height: rowHeight }}>
                  <div className="absolute top-2 rounded-md flex items-center px-2" style={{
                    left: offset * dayWidth, width: Math.max(duration * dayWidth, 20), height: rowHeight - 16,
                    backgroundColor: PRIORITY_CONFIG[task.priority].color + "30", borderLeft: `3px solid ${PRIORITY_CONFIG[task.priority].color}`,
                  }}>
                    <span className="text-xs text-gray-600 truncate">{task.assigneeName?.split(" ")[0] ?? ""}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Analytics Component
function Analytics({ projectId }: { projectId: string }) {
  const [data, setData] = useState<any>(null);
  useEffect(() => { fetchAnalytics(projectId).then(setData); }, [projectId]);

  if (!data) return <div className="flex items-center justify-center h-64 text-gray-500">Loading...</div>;

  const doneCount = data.byStatus.find((s: any) => s.status === "done")?.count ?? 0;
  const rate = data.totalTasks > 0 ? Math.round((doneCount / data.totalTasks) * 100) : 0;

  const BarChart = ({ items, config }: { items: { key: string; count: number }[]; config: Record<string, { label: string; color: string }> }) => {
    const max = Math.max(...items.map((i) => i.count), 1);
    return (
      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.key} className="flex items-center gap-3">
            <span className="text-sm text-gray-600 w-24 text-right">{config[item.key]?.label ?? item.key}</span>
            <div className="flex-1 bg-gray-100 rounded-full h-6 overflow-hidden">
              <div className="h-full rounded-full flex items-center px-2" style={{
                width: `${(item.count / max) * 100}%`, minWidth: item.count > 0 ? "24px" : "0",
                backgroundColor: config[item.key]?.color ?? "#6b7280",
              }}>
                <span className="text-xs text-white font-medium">{item.count}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="p-6 max-w-5xl">
      <h2 className="text-lg font-semibold text-gray-800 mb-6">Project Analytics</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Total Tasks", value: data.totalTasks, color: "bg-blue-50 text-blue-700" },
          { label: "Completed", value: doneCount, color: "bg-green-50 text-green-700" },
          { label: "Completion Rate", value: `${rate}%`, color: "bg-indigo-50 text-indigo-700" },
          { label: "Comments", value: data.totalComments, color: "bg-amber-50 text-amber-700" },
        ].map((card) => (
          <div key={card.label} className={`rounded-lg p-4 ${card.color}`}>
            <p className="text-xs font-medium opacity-80 mb-1">{card.label}</p>
            <p className="text-2xl font-bold">{card.value}</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Tasks by Status</h3>
          <BarChart items={data.byStatus.map((s: any) => ({ key: s.status, count: s.count }))} config={STATUS_CONFIG} />
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Tasks by Priority</h3>
          <BarChart items={data.byPriority.map((p: any) => ({ key: p.priority, count: p.count }))} config={PRIORITY_CONFIG} />
        </div>
      </div>
    </div>
  );
}

// Team Panel Component
function TeamPanel({ members, onRefresh }: { members: Member[]; onRefresh: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    await createMember({ name: name.trim(), email: email.trim(), role });
    setName(""); setEmail(""); setRole("member"); setShowForm(false); onRefresh();
  };

  return (
    <div className="p-6 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-gray-800">Team Members</h2>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
          {showForm ? "Cancel" : "Add Member"}
        </button>
      </div>
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" required /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" required /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
              <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
                <option value="member">Member</option><option value="lead">Lead</option><option value="developer">Developer</option><option value="designer">Designer</option>
              </select></div>
          </div>
          <button type="submit" className="mt-4 px-4 py-2 text-sm bg-indigo-600 text-white rounded-md">Save</button>
        </form>
      )}
      <div className="space-y-3">
        {members.map((m) => (
          <div key={m.id} className="bg-white rounded-lg border border-gray-200 p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-semibold text-sm">
              {m.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)}
            </div>
            <div className="flex-1"><p className="text-sm font-medium text-gray-800">{m.name}</p><p className="text-xs text-gray-500">{m.email}</p></div>
            <span className="text-xs px-2.5 py-1 bg-gray-100 text-gray-600 rounded-full capitalize">{m.role}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Task Modal Component
function TaskModal({ task, members, projectId, onClose, onSaved }: {
  task: Task | null; members: Member[]; projectId: string; onClose: () => void; onSaved: () => void;
}) {
  const isNew = !task;
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "backlog");
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? "medium");
  const [assigneeId, setAssigneeId] = useState(task?.assigneeId ?? "");
  const [startDate, setStartDate] = useState(task?.startDate?.slice(0, 10) ?? "");
  const [dueDate, setDueDate] = useState(task?.dueDate?.slice(0, 10) ?? "");
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentBody, setCommentBody] = useState("");
  const [commentAuthor, setCommentAuthor] = useState(members[0]?.id ?? "");

  useEffect(() => { if (task) fetchComments(task.id).then(setComments); }, [task]);

  const handleSave = async () => {
    if (!title.trim()) return;
    const payload = { title: title.trim(), description, status, priority, assigneeId: assigneeId || null, startDate: startDate || null, dueDate: dueDate || null };
    if (isNew) await createTask({ ...payload, projectId });
    else await updateTask(task.id, payload);
    onSaved(); onClose();
  };

  const handleDelete = async () => { if (task && confirm("Delete this task?")) { await deleteTask(task.id); onSaved(); onClose(); } };

  const handleAddComment = async () => {
    if (!commentBody.trim() || !commentAuthor || !task) return;
    await createComment({ taskId: task.id, authorId: commentAuthor, body: commentBody.trim() });
    setCommentBody(""); setComments(await fetchComments(task.id));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[85vh] overflow-y-auto mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold">{isNew ? "New Task" : "Edit Task"}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">x</button>
        </div>
        <div className="px-6 py-4 space-y-4">
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm resize-none" rows={3} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
                {COLUMNS.map((s) => <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>)}
              </select></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
                {(["low", "medium", "high", "urgent"] as TaskPriority[]).map((p) => <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>)}
              </select></div>
          </div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Assignee</label>
            <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
              <option value="">Unassigned</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" /></div>
          </div>
          {!isNew && (
            <div className="border-t border-gray-200 pt-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Comments ({comments.length})</h3>
              <div className="space-y-3 mb-4 max-h-48 overflow-y-auto">
                {comments.map((c) => (
                  <div key={c.id} className="bg-gray-50 rounded-md p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-gray-700">{c.authorName ?? "Unknown"}</span>
                      <span className="text-xs text-gray-400">{new Date(c.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-gray-600">{c.body}</p>
                  </div>
                ))}
              </div>
              {members.length > 0 && (
                <div className="flex gap-2">
                  <select value={commentAuthor} onChange={(e) => setCommentAuthor(e.target.value)} className="px-2 py-1.5 border border-gray-300 rounded-md text-xs w-28">
                    {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                  <input type="text" value={commentBody} onChange={(e) => setCommentBody(e.target.value)} placeholder="Write a comment..."
                    className="flex-1 px-3 py-1.5 border border-gray-300 rounded-md text-sm" onKeyDown={(e) => { if (e.key === "Enter") handleAddComment(); }} />
                  <button onClick={handleAddComment} className="px-3 py-1.5 bg-indigo-600 text-white rounded-md text-sm">Post</button>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
          <div>{!isNew && <button onClick={handleDelete} className="px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md">Delete</button>}</div>
          <div className="flex gap-2">
            <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-md">Cancel</button>
            <button onClick={handleSave} disabled={!title.trim()} className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-md disabled:opacity-50">
              {isNew ? "Create" : "Save"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Main App
export default function HomePage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [view, setView] = useState<View>("kanban");
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showModal, setShowModal] = useState(false);

  const loadProjects = useCallback(async () => { const data = await fetchProjects(); setProjects(data); return data; }, []);
  const loadMembers = useCallback(async () => { setMembers(await fetchMembers()); }, []);
  const loadTasks = useCallback(async (id: string) => { setTasks(await fetchTasks(id)); }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [list] = await Promise.all([loadProjects(), loadMembers()]);
      if (list.length > 0) setSelectedId(list[0].id);
      setLoading(false);
    })();
  }, [loadProjects, loadMembers]);

  useEffect(() => { if (selectedId) loadTasks(selectedId); else setTasks([]); }, [selectedId, loadTasks]);

  const handleSeed = async () => {
    await seedData();
    const list = await loadProjects();
    await loadMembers();
    if (list.length > 0) setSelectedId(list[list.length - 1].id);
  };

  const handleCreate = async (name: string) => { const p = await createProject({ name }); await loadProjects(); setSelectedId(p.id); };
  const handleDelete = async (id: string) => { await deleteProject(id); const remaining = await loadProjects(); if (selectedId === id) setSelectedId(remaining[0]?.id ?? null); };
  const refreshTasks = () => { if (selectedId) loadTasks(selectedId); };
  const openTask = (t: Task | null) => { setSelectedTask(t); setShowModal(true); };
  const closeModal = () => { setSelectedTask(null); setShowModal(false); };

  const project = projects.find((p) => p.id === selectedId);

  if (loading) return <div className="flex items-center justify-center h-screen"><p className="text-gray-500 text-lg">Loading...</p></div>;

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar projects={projects} selectedId={selectedId} onSelect={setSelectedId} onCreate={handleCreate}
        onDelete={handleDelete} onSeed={handleSeed} view={view} onChangeView={setView} />
      <main className="flex-1 overflow-auto">
        {project ? (
          <div className="h-full flex flex-col">
            <header className="px-6 py-4 bg-white border-b border-gray-200">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: project.color }} />
                <h1 className="text-xl font-semibold">{project.name}</h1>
              </div>
              {project.description && <p className="text-sm text-gray-500 mt-1 ml-6">{project.description}</p>}
            </header>
            <div className="flex-1 overflow-auto">
              {view === "kanban" && <KanbanBoard tasks={tasks} members={members} projectId={project.id} onRefresh={refreshTasks} onOpenTask={openTask} />}
              {view === "gantt" && <GanttChart tasks={tasks} />}
              {view === "analytics" && <Analytics projectId={project.id} />}
              {view === "team" && <TeamPanel members={members} onRefresh={loadMembers} />}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-700 mb-2">No project selected</h2>
              <p className="text-gray-500 mb-4">Create a new project or load demo data.</p>
              <button onClick={handleSeed} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Load Demo Data</button>
            </div>
          </div>
        )}
      </main>
      {showModal && <TaskModal task={selectedTask} members={members} projectId={selectedId!} onClose={closeModal} onSaved={refreshTasks} />}
    </div>
  );
}
