import type { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env";
import { prisma } from "../config/prisma";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function login(request: Request, response: Response, next: NextFunction) {
  const input = loginSchema.safeParse(request.body);
  if (!input.success) {
    response.status(400).json({ error: "Valid email and password are required" });
    return;
  }
  try {
    const user = await prisma.user.findUnique({
      where: { email: input.data.email },
      include: { role: true },
    });
    if (!user || !(await bcrypt.compare(input.data.password, user.passwordHash))) {
      response.status(401).json({ error: "Invalid email or password" });
      return;
    }
    const token = jwt.sign({ role: user.role.name }, env.JWT_SECRET, {
      subject: user.id,
      expiresIn: "8h",
    });
    response.json({
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role.name },
    });
  } catch (error) {
    next(error);
  }
}
