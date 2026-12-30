import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { requireApiUser } from "@/lib/auth/session";

export async function GET() {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const notifications = await prisma.notification.findMany({
    where: { userId: current.user.id },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    markAllRead?: boolean;
    read?: boolean;
  };

  if (body.markAllRead) {
    await prisma.notification.updateMany({
      where: { userId: current.user.id, read: false },
      data: { read: true },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.id) {
    await prisma.notification.updateMany({
      where: { id: body.id, userId: current.user.id },
      data: { read: body.read ?? true },
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid request" }, { status: 400 });
}

export async function DELETE(request: Request) {
  const current = await requireApiUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (id) {
    await prisma.notification.deleteMany({
      where: { id, userId: current.user.id },
    });
  } else {
    await prisma.notification.deleteMany({
      where: { userId: current.user.id, read: true },
    });
  }

  return NextResponse.json({ ok: true });
}
