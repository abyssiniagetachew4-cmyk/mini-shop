import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { ApiError, handleError, readJson } from "@/lib/http";

const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.email("Invalid email").max(254).transform((e) => e.toLowerCase()),
  // bcrypt only uses the first 72 bytes, so cap the length there
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters"),
});

export async function POST(req: Request) {
  try {
    const data = registerSchema.parse(await readJson(req));

    const existing = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (existing) throw new ApiError(409, "Email is already registered");

    const passwordHash = await bcrypt.hash(data.password, 12);

    let user;
    try {
      user = await prisma.user.create({
        data: { name: data.name, email: data.email, passwordHash },
        select: { id: true, email: true, name: true, role: true },
      });
    } catch (e) {
      // two simultaneous registrations with the same email
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        throw new ApiError(409, "Email is already registered");
      }
      throw e;
    }

    await createSession(user.id);
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}