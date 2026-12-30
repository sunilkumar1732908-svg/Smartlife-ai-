import { prisma } from "@/lib/database/prisma";
import { hashPassword } from "@/lib/auth/session";
import { subDays, addDays, setHours, setMinutes } from "date-fns";

function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function seedSampleDataForUser(userId: string) {
  const existingTasks = await prisma.task.count({ where: { userId } });
  if (existingTasks > 0) return;

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  // Tasks with subtasks
  await prisma.task.create({
    data: {
      userId,
      title: "Finalize Q1 Product Strategy Deck",
      description:
        "Consolidate user research insights and align milestones with engineering.",
      status: "IN_PROGRESS",
      priority: "CRITICAL",
      category: "Work",
      dueDate: setHours(setMinutes(now, 0), 17),
      estimatedMinutes: 90,
      isSample: true,
      subtasks: {
        create: [
          { title: "Review retention cohort charts", completed: true },
          { title: "Draft executive summary slide", completed: false },
          { title: "Share deck for async review", completed: false },
        ],
      },
    },
  });

  await prisma.task.create({
    data: {
      userId,
      title: "Review monthly investment allocation",
      description:
        "Rebalance index ETF contributions and confirm automated SIP transfer.",
      status: "TODO",
      priority: "HIGH",
      category: "Finance",
      dueDate: addDays(now, 1),
      estimatedMinutes: 35,
      isSample: true,
      subtasks: {
        create: [
          { title: "Check emergency fund target", completed: true },
          { title: "Confirm monthly recurring transfer", completed: false },
        ],
      },
    },
  });

  await prisma.task.create({
    data: {
      userId,
      title: "45-minute Zone 2 cardio & mobility",
      description: "Steady pace run followed by 10 minutes hip/ankle mobility.",
      status: "DONE",
      priority: "MEDIUM",
      category: "Health",
      dueDate: now,
      completedAt: now,
      estimatedMinutes: 45,
      isSample: true,
    },
  });

  await prisma.task.create({
    data: {
      userId,
      title: "Prepare healthy meal prep list for the week",
      description: "High-protein bowls, salmon, quinoa, greens, and berries.",
      status: "TODO",
      priority: "LOW",
      category: "Lifestyle",
      dueDate: addDays(now, 2),
      estimatedMinutes: 25,
      isSample: true,
    },
  });

  await prisma.task.create({
    data: {
      userId,
      title: "Pay electricity & fiber internet bills",
      description: "Verify auto-debit status before billing cutoff.",
      status: "TODO",
      priority: "HIGH",
      category: "Finance",
      dueDate: subDays(now, 1),
      estimatedMinutes: 15,
      isSample: true,
    },
  });

  // Calendar Events for today & upcoming days
  await prisma.calendarEvent.createMany({
    data: [
      {
        userId,
        title: "Deep Work: Architecture & Roadmap",
        description: "Uninterrupted focus block for high-leverage work.",
        startTime: setHours(setMinutes(now, 0), 9),
        endTime: setHours(setMinutes(now, 0), 11),
        category: "Deep Work",
        color: "#6366F1",
        isTimeBlock: true,
        isSample: true,
      },
      {
        userId,
        title: "Product Design Sync",
        description: "Weekly design critique and sprint alignment.",
        startTime: setHours(setMinutes(now, 30), 13),
        endTime: setHours(setMinutes(now, 30), 14),
        category: "Work",
        location: "Zoom / Huddle",
        color: "#06B6D4",
        isSample: true,
      },
      {
        userId,
        title: "Strength & Mobility Session",
        description: "Upper body compound lifts + core stability.",
        startTime: setHours(setMinutes(now, 0), 18),
        endTime: setHours(setMinutes(now, 0), 19),
        category: "Fitness",
        location: "Equinox / Home Gym",
        color: "#10B981",
        isTimeBlock: true,
        isSample: true,
      },
      {
        userId,
        title: "Weekly Finance & Goal Review",
        description: "Audit weekly cash flow and milestone progress.",
        startTime: setHours(setMinutes(addDays(now, 1), 0), 10),
        endTime: setHours(setMinutes(addDays(now, 1), 45), 10),
        category: "Finance",
        color: "#8B5CF6",
        isSample: true,
      },
    ],
  });

  // Transactions (Income & Expenses across last 45 days)
  await prisma.transaction.createMany({
    data: [
      {
        userId,
        type: "INCOME",
        amount: 6400,
        category: "Salary",
        description: "Monthly Primary Salary Deposit",
        merchant: "Acme Labs Inc.",
        paymentMethod: "Bank Transfer",
        date: subDays(now, 12),
        isRecurring: true,
        isSample: true,
      },
      {
        userId,
        type: "INCOME",
        amount: 950,
        category: "Freelance",
        description: "Advisory Design Retainer",
        merchant: "Northstar Studio",
        paymentMethod: "Bank Transfer",
        date: subDays(now, 4),
        isSample: true,
      },
      {
        userId,
        type: "EXPENSE",
        amount: 1650,
        category: "Rent",
        description: "Monthly Apartment Rent",
        merchant: "Skyline Residences",
        paymentMethod: "Auto Debit",
        date: subDays(now, 10),
        isRecurring: true,
        isSample: true,
      },
      {
        userId,
        type: "EXPENSE",
        amount: 142.5,
        category: "Food",
        description: "Organic Groceries & Produce",
        merchant: "Whole Foods Market",
        paymentMethod: "Card",
        date: subDays(now, 2),
        isSample: true,
      },
      {
        userId,
        type: "EXPENSE",
        amount: 68.0,
        category: "Transportation",
        description: "Monthly Metro & Ride Share",
        merchant: "City Transit",
        paymentMethod: "Card",
        date: subDays(now, 3),
        isSample: true,
      },
      {
        userId,
        type: "EXPENSE",
        amount: 185.0,
        category: "Bills",
        description: "Fiber Internet, Cloud & Utilities",
        merchant: "Consolidated Energy",
        paymentMethod: "Auto Debit",
        date: subDays(now, 6),
        isRecurring: true,
        isSample: true,
      },
      {
        userId,
        type: "EXPENSE",
        amount: 94.0,
        category: "Healthcare",
        description: "Supplements & Wellness Check",
        merchant: "Vitality Pharmacy",
        paymentMethod: "Card",
        date: subDays(now, 5),
        isSample: true,
      },
      {
        userId,
        type: "EXPENSE",
        amount: 450.0,
        category: "Investment",
        description: "S&P 500 Index ETF Contribution",
        merchant: "Vanguard Brokerage",
        paymentMethod: "Bank Transfer",
        date: subDays(now, 7),
        isRecurring: true,
        isSample: true,
      },
      {
        userId,
        type: "EXPENSE",
        amount: 58.9,
        category: "Entertainment",
        description: "Concert & Streaming Subscriptions",
        merchant: "TicketHub",
        paymentMethod: "Card",
        date: subDays(now, 1),
        isSample: true,
      },
      // Previous month sample entries for trend comparison
      {
        userId,
        type: "INCOME",
        amount: 6400,
        category: "Salary",
        description: "Previous Month Salary",
        merchant: "Acme Labs Inc.",
        paymentMethod: "Bank Transfer",
        date: subDays(now, 42),
        isRecurring: true,
        isSample: true,
      },
      {
        userId,
        type: "EXPENSE",
        amount: 1650,
        category: "Rent",
        description: "Previous Month Rent",
        merchant: "Skyline Residences",
        paymentMethod: "Auto Debit",
        date: subDays(now, 40),
        isRecurring: true,
        isSample: true,
      },
      {
        userId,
        type: "EXPENSE",
        amount: 490,
        category: "Food",
        description: "Previous Month Dining & Groceries",
        merchant: "Various",
        paymentMethod: "Card",
        date: subDays(now, 35),
        isSample: true,
      },
    ],
  });

  // Budgets
  await prisma.budget.createMany({
    data: [
      {
        userId,
        category: "Food",
        monthlyLimit: 550,
        month: currentMonth,
        year: currentYear,
        alertThreshold: 80,
      },
      {
        userId,
        category: "Transportation",
        monthlyLimit: 200,
        month: currentMonth,
        year: currentYear,
        alertThreshold: 80,
      },
      {
        userId,
        category: "Entertainment",
        monthlyLimit: 180,
        month: currentMonth,
        year: currentYear,
        alertThreshold: 80,
      },
      {
        userId,
        category: "Bills",
        monthlyLimit: 300,
        month: currentMonth,
        year: currentYear,
        alertThreshold: 85,
      },
    ],
  });

  // Habits + 21 days of realistic logs
  const habit1 = await prisma.habit.create({
    data: {
      userId,
      title: "Morning Deep Focus (45m)",
      description: "Zero phone notifications for first 45 minutes of work.",
      category: "Productivity",
      color: "#6366F1",
      frequency: "daily",
      targetPerWeek: 7,
      reminderTime: "08:00",
      currentStreak: 6,
      bestStreak: 14,
      isSample: true,
    },
  });

  const habit2 = await prisma.habit.create({
    data: {
      userId,
      title: "2.5L Hydration",
      description: "Track daily electrolyte & water intake.",
      category: "Health",
      color: "#06B6D4",
      frequency: "daily",
      targetPerWeek: 7,
      reminderTime: "10:00",
      currentStreak: 9,
      bestStreak: 18,
      isSample: true,
    },
  });

  const habit3 = await prisma.habit.create({
    data: {
      userId,
      title: "Evening Reading (20 pages)",
      description: "Read non-fiction or technical literature before sleep.",
      category: "Learning",
      color: "#10B981",
      frequency: "daily",
      targetPerWeek: 5,
      reminderTime: "21:30",
      currentStreak: 4,
      bestStreak: 11,
      isSample: true,
    },
  });

  const habitLogsData: Array<{
    habitId: string;
    userId: string;
    date: string;
    completed: boolean;
  }> = [];

  for (let i = 0; i < 28; i++) {
    const dKey = dateKey(subDays(now, i));
    if (i < 6 || (i > 7 && i < 20)) {
      habitLogsData.push({
        habitId: habit1.id,
        userId,
        date: dKey,
        completed: true,
      });
    }
    if (i < 9 || (i > 10 && i < 25)) {
      habitLogsData.push({
        habitId: habit2.id,
        userId,
        date: dKey,
        completed: true,
      });
    }
    if (i < 4 || i % 2 === 0) {
      habitLogsData.push({
        habitId: habit3.id,
        userId,
        date: dKey,
        completed: true,
      });
    }
  }
  await prisma.habitLog.createMany({
    data: habitLogsData,
    skipDuplicates: true,
  });

  // Goals & Milestones
  await prisma.goal.create({
    data: {
      userId,
      title: "Build 6-Month Emergency & Opportunity Fund",
      description: "Consistent automated monthly savings into high-yield reserve.",
      category: "FINANCIAL",
      targetValue: 15000,
      currentValue: 9750,
      unit: "USD",
      deadline: addDays(now, 150),
      status: "ACTIVE",
      isSample: true,
      milestones: {
        create: [
          { title: "First $5,000 baseline", targetAmount: 5000, completed: true, orderIndex: 0 },
          { title: "Reach $10,000 milestone", targetAmount: 10000, completed: false, orderIndex: 1 },
          { title: "Full $15,000 reserve complete", targetAmount: 15000, completed: false, orderIndex: 2 },
        ],
      },
    },
  });

  await prisma.goal.create({
    data: {
      userId,
      title: "Run Half Marathon Under 1h 50m",
      description: "Progressive weekly mileage + strength conditioning.",
      category: "FITNESS",
      targetValue: 21.1,
      currentValue: 14.5,
      unit: "km",
      deadline: addDays(now, 75),
      status: "ACTIVE",
      isSample: true,
      milestones: {
        create: [
          { title: "Complete 10km tempo under 50m", completed: true, orderIndex: 0 },
          { title: "Complete 16km long run", completed: false, orderIndex: 1 },
          { title: "Race day 21.1km finish", completed: false, orderIndex: 2 },
        ],
      },
    },
  });

  // Health Records (Last 7 days)
  const healthRecords = Array.from({ length: 7 }).map((_, idx) => {
    const d = subDays(now, 6 - idx);
    return {
      userId,
      date: dateKey(d),
      steps: 7600 + idx * 480,
      waterMl: 2100 + (idx % 3) * 250,
      sleepHours: Number((6.9 + (idx % 4) * 0.35).toFixed(1)),
      weightKg: Number((72.4 - idx * 0.1).toFixed(1)),
      caloriesIn: 2150 + (idx % 2) * 120,
      caloriesOut: 2450 + idx * 60,
      moodScore: 7 + (idx % 3),
      restingHr: 58 - (idx % 2),
      source: "MANUAL" as const,
      isSample: true,
    };
  });
  await prisma.healthRecord.createMany({
    data: healthRecords,
    skipDuplicates: true,
  });

  // Workouts
  await prisma.workout.createMany({
    data: [
      {
        userId,
        title: "Upper Body Hypertrophy & Core",
        category: "Strength",
        durationMinutes: 52,
        caloriesBurned: 410,
        exercises: [
          { name: "Incline Dumbbell Press", sets: 4, reps: "10" },
          { name: "Weighted Pull-Ups", sets: 4, reps: "8" },
          { name: "Hanging Leg Raises", sets: 3, reps: "15" },
        ],
        date: subDays(now, 1),
        source: "MANUAL",
        isSample: true,
      },
      {
        userId,
        title: "Zone 2 Tempo Run",
        category: "Cardio",
        durationMinutes: 40,
        caloriesBurned: 465,
        exercises: [{ name: "Outdoor Aerobic Run", duration: "40 min" }],
        date: subDays(now, 3),
        source: "MANUAL",
        isSample: true,
      },
    ],
  });

  // Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId,
        type: "TASK",
        title: "Critical task due today",
        message: "Finalize Q1 Product Strategy Deck is scheduled for today at 5:00 PM.",
        actionUrl: "/dashboard/tasks",
      },
      {
        userId,
        type: "AI",
        title: "SmartLife AI Weekly Briefing ready",
        message: "Your savings rate is pacing ahead of target. Ask SmartLife AI for a 7-day plan.",
        actionUrl: "/dashboard/assistant",
      },
      {
        userId,
        type: "HABIT",
        title: "9-day hydration streak active",
        message: "Log today's 2.5L hydration goal to extend your streak to 10 days.",
        actionUrl: "/dashboard/habits",
      },
    ],
  });
}

export async function getOrCreateDemoUser() {
  const demoEmail = "alex.mercer@smartlife.ai";
  let user = await prisma.user.findUnique({
    where: { email: demoEmail },
  });

  if (!user) {
    const passwordHash = await hashPassword("SmartLifeDemo2026!");
    user = await prisma.user.create({
      data: {
        email: demoEmail,
        passwordHash,
        onboardingCompleted: true,
        planTier: "PRO",
        profile: {
          create: {
            fullName: "Alex Mercer",
            occupation: "Product Architect",
            location: "San Francisco, CA",
            weatherCity: "San Francisco",
            bio: "Building intentional systems for deep work, health, and long-term wealth.",
          },
        },
        preferences: {
          create: {
            theme: "dark",
            currency: "USD",
            timezone: "America/Los_Angeles",
            productivityStyle: "deep_work",
            focusAreas: ["productivity", "finance", "health", "habits"],
          },
        },
      },
    });
    await seedSampleDataForUser(user.id);
  }

  return user;
}
