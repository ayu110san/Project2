// Types
export type TaskStatus = "backlog" | "todo" | "in_progress" | "review" | "done";
export type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  assigneeName: string | null;
  startDate: string | null;
  dueDate: string | null;
}

export interface Comment {
  id: string;
  taskId: string;
  authorId: string;
  authorName: string | null;
  body: string;
  createdAt: string;
}

export const COLUMNS: TaskStatus[] = ["backlog", "todo", "in_progress", "review", "done"];

export const STATUS_CONFIG: Record<TaskStatus, { label: string; color: string }> = {
  backlog: { label: "Backlog", color: "#94a3b8" },
  todo: { label: "To Do", color: "#3b82f6" },
  in_progress: { label: "In Progress", color: "#f59e0b" },
  review: { label: "Review", color: "#8b5cf6" },
  done: { label: "Done", color: "#22c55e" },
};

export const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string }> = {
  low: { label: "Low", color: "#94a3b8" },
  medium: { label: "Medium", color: "#3b82f6" },
  high: { label: "High", color: "#f59e0b" },
  urgent: { label: "Urgent", color: "#ef4444" },
};

// API helpers
async function api<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export const fetchProjects = () => api<Project[]>("/api/data?type=projects");
export const fetchMembers = () => api<Member[]>("/api/data?type=members");
export const fetchTasks = (projectId: string) => api<Task[]>(`/api/data?type=tasks&projectId=${projectId}`);
export const fetchComments = (taskId: string) => api<Comment[]>(`/api/data?type=comments&taskId=${taskId}`);
export const fetchAnalytics = (projectId: string) => api<any>(`/api/data?type=analytics&projectId=${projectId}`);

export const createProject = (data: { name: string }) =>
  api<Project>("/api/data", { method: "POST", body: JSON.stringify({ type: "project", ...data }) });

export const deleteProject = (id: string) =>
  api<any>("/api/data", { method: "DELETE", body: JSON.stringify({ type: "project", id }) });

export const createMember = (data: { name: string; email: string; role?: string }) =>
  api<Member>("/api/data", { method: "POST", body: JSON.stringify({ type: "member", ...data }) });

export const createTask = (data: Record<string, unknown>) =>
  api<Task>("/api/data", { method: "POST", body: JSON.stringify({ type: "task", ...data }) });

export const updateTask = (id: string, data: Record<string, unknown>) =>
  api<Task>("/api/data", { method: "PATCH", body: JSON.stringify({ type: "task", id, ...data }) });

export const deleteTask = (id: string) =>
  api<any>("/api/data", { method: "DELETE", body: JSON.stringify({ type: "task", id }) });

export const createComment = (data: { taskId: string; authorId: string; body: string }) =>
  api<Comment>("/api/data", { method: "POST", body: JSON.stringify({ type: "comment", ...data }) });

export const seedData = () =>
  api<any>("/api/data", { method: "POST", body: JSON.stringify({ type: "seed" }) });
