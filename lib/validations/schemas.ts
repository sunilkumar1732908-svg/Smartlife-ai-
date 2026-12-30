import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().email("Please enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const onboardingSchema = z.object({
  fullName: z.string().min(2).max(80).optional(),
  currency: z.enum(["USD", "INR", "EUR", "GBP", "CAD", "AUD", "JPY"]).default("USD"),
  timezone: z.string().min(1).max(64).default("UTC"),
  productivityStyle: z.enum(["deep_work", "balanced", "sprint", "flexible"]).default("balanced"),
  focusAreas: z.array(z.string()).default(["productivity", "finance", "health"]),
  primaryGoalTitle: z.string().max(120).optional(),
  weatherCity: z.string().max(80).optional(),
});

export const taskCreateSchema = z.object({
  title: z.string().min(1, "Task title is required").max(160),
  description: z.string().max(2000).optional().nullable(),
  status: z.enum(["TODO", "IN_PROGRESS", "DONE"]).default("TODO"),
  priority: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]).default("MEDIUM"),
  category: z.string().min(1).max(50).default("General"),
  dueDate: z.string().optional().nullable(),
  recurringRule: z.string().max(50).optional().nullable(),
  estimatedMinutes: z.number().int().min(1).max(1440).optional().nullable(),
  subtasks: z.array(z.string().min(1).max(160)).optional(),
});

export const taskUpdateSchema = z.object({
  title: z.string().min(1).max(160).optional(),
  description: z.string().max(2000).optional().nullable(),
  status: z.enum(["TODO", "IN_PROGRESS", "DONE"]).optional(),
  priority: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]).optional(),
  category: z.string().min(1).max(50).optional(),
  dueDate: z.string().optional().nullable(),
  recurringRule: z.string().max(50).optional().nullable(),
  estimatedMinutes: z.number().int().min(1).max(1440).optional().nullable(),
  orderIndex: z.number().int().optional(),
});

export const eventCreateSchema = z.object({
  title: z.string().min(1, "Event title is required").max(160),
  description: z.string().max(2000).optional().nullable(),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  allDay: z.boolean().default(false),
  category: z.string().min(1).max(50).default("Personal"),
  location: z.string().max(200).optional().nullable(),
  reminderMinutes: z.number().int().min(0).max(10080).optional().nullable(),
  recurringRule: z.string().max(50).optional().nullable(),
  color: z.string().max(24).default("#6366F1"),
  isTimeBlock: z.boolean().default(false),
  linkedTaskId: z.string().optional().nullable(),
});

export const transactionCreateSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE"]),
  amount: z.number().positive("Amount must be greater than zero"),
  category: z.string().min(1).max(50),
  description: z.string().min(1, "Description is required").max(200),
  merchant: z.string().max(100).optional().nullable(),
  paymentMethod: z.string().min(1).max(40).default("Card"),
  date: z.string().optional(),
  isRecurring: z.boolean().default(false),
});

export const budgetUpsertSchema = z.object({
  category: z.string().min(1).max(50),
  monthlyLimit: z.number().positive("Monthly limit must be positive"),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
  alertThreshold: z.number().int().min(10).max(100).default(80),
});

export const habitCreateSchema = z.object({
  title: z.string().min(1, "Habit title is required").max(120),
  description: z.string().max(500).optional().nullable(),
  category: z.string().min(1).max(50).default("Wellness"),
  color: z.string().max(24).default("#10B981"),
  frequency: z.enum(["daily", "weekdays", "weekly"]).default("daily"),
  targetPerWeek: z.number().int().min(1).max(7).default(7),
  reminderTime: z.string().max(10).optional().nullable(),
});

export const goalCreateSchema = z.object({
  title: z.string().min(1, "Goal title is required").max(160),
  description: z.string().max(1000).optional().nullable(),
  category: z.enum([
    "FINANCIAL",
    "CAREER",
    "FITNESS",
    "EDUCATION",
    "PERSONAL_DEVELOPMENT",
    "LIFESTYLE",
  ]),
  targetValue: z.number().positive().default(100),
  currentValue: z.number().min(0).default(0),
  unit: z.string().min(1).max(24).default("%"),
  deadline: z.string().optional().nullable(),
  milestones: z
    .array(
      z.object({
        title: z.string().min(1).max(160),
        targetAmount: z.number().optional().nullable(),
        dueDate: z.string().optional().nullable(),
      })
    )
    .optional(),
  aiGeneratedPlan: z.any().optional(),
});

export const healthRecordSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  steps: z.number().int().min(0).max(200000).default(0),
  waterMl: z.number().int().min(0).max(20000).default(0),
  sleepHours: z.number().min(0).max(24).default(0),
  weightKg: z.number().min(20).max(400).optional().nullable(),
  caloriesIn: z.number().int().min(0).max(20000).default(0),
  caloriesOut: z.number().int().min(0).max(20000).default(0),
  moodScore: z.number().int().min(1).max(10).optional().nullable(),
  restingHr: z.number().int().min(30).max(220).optional().nullable(),
  source: z.enum(["MANUAL", "DEVICE"]).default("MANUAL"),
  notes: z.string().max(500).optional().nullable(),
});

export const workoutCreateSchema = z.object({
  title: z.string().min(1, "Workout title is required").max(120),
  category: z.string().min(1).max(50).default("Strength"),
  durationMinutes: z.number().int().min(1).max(600),
  caloriesBurned: z.number().int().min(0).max(10000).default(0),
  exercises: z
    .array(
      z.object({
        name: z.string().min(1),
        sets: z.number().int().min(1).optional(),
        reps: z.string().optional(),
        duration: z.string().optional(),
      })
    )
    .default([]),
  date: z.string().optional(),
  notes: z.string().max(500).optional().nullable(),
  source: z.enum(["MANUAL", "DEVICE"]).default("MANUAL"),
});
