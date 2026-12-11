import type { Plan } from "@workspace/api-zod";

export function assertPlanPassageEditable(plan: Pick<Plan, "completedAyahs" | "tasks">) {
  if (plan.completedAyahs > 0 || plan.tasks.some(task => task.completed)) {
    throw Object.assign(
      new Error("This plan has memorised sessions. Delete it and start a new plan to change its Surah or range; your learning history will be kept."),
      { status: 409 },
    );
  }
}

export function removePlanPreservingHistory<T extends { plans: Plan[] }>(data: T, id: string): T {
  const plan = data.plans.find(item => item.id === id);
  if (!plan) throw Object.assign(new Error("Plan not found"), { status: 404 });

  return { ...data, plans: data.plans.filter(item => item.id !== id) };
}
