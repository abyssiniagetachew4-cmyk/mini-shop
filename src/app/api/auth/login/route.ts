import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { ApiError, handleError, readJson } from "@/lib/http";

const loginSchema = z.object({
  email: z.email("Invalid email").transform((e) => e.toLowerCase()),
  password: z.string().min(1, "Password is required").max(72),
});

// Real bcrypt hash (cost 12) of a random string, so unknown emails cost the same time as known ones
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 12);
export async function POST(req: Request) {
  try {
    const data = loginSchema.parse(await readJson(req));

    const user = await prisma.user.findUnique({ where: { email: data.email } });
    const valid = await bcrypt.compare(
      data.password,
      user?.passwordHash ?? DUMMY_HASH,
    );

    if (!user || !valid) throw new ApiError(401, "Invalid email or password");

    await createSession(user.id);
    return NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
  } catch (err) {
    return handleError(err);
  }
}