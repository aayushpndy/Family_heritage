import type { Express, Request, Response } from "express";
import type { Server } from "http";
import { storage, hashPassword, verifyPassword } from "./storage";
import { sendOtpEmail } from "./mail";
import { api } from "@shared/routes";
import { z } from "zod";
import session from "express-session";
import pgSession from "connect-pg-simple";

const PgSession = pgSession(session);

declare global {
  namespace Express {
    interface Request {
      session: any & { userId?: number };
    }
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Session middleware
  app.use(
    session({
      store: new PgSession({
        conString: process.env.DATABASE_URL,
      }),
      secret: process.env.SESSION_SECRET || "dev-secret-key",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
      },
    })
  );

  // Auth middleware
  const requireAuth = (req: Request, res: Response, next: any) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  };

  // Auth routes
  app.post(api.auth.register.path, async (req, res) => {
    try {
      const input = api.auth.register.input.parse(req.body);

      const existingUser = await storage.getUserByEmail(input.email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const passwordHash = await hashPassword(input.password);
      const user = await storage.createUser(input.email, passwordHash);

      req.session.userId = user.id;
      res.status(201).json({ id: user.id, email: user.email });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.post(api.auth.login.path, async (req, res) => {
    try {
      const input = api.auth.login.input.parse(req.body);

      const user = await storage.getUserByEmail(input.email);
      if (!user || !user.passwordHash) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const isValid = await verifyPassword(input.password, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      req.session.userId = user.id;
      res.json({ id: user.id, email: user.email });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.get(api.auth.me.path, async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = await storage.getUserById(req.session.userId);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    res.json({ id: user.id, email: user.email });
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.session.destroy(() => {
      res.json({ message: "Logged out" });
    });
  });

  // Password reset routes
  app.post(api.auth.forgotPassword.path, async (req, res) => {
    try {
      const input = api.auth.forgotPassword.input.parse(req.body);

      const user = await storage.getUserByEmail(input.email);
      if (!user) {
        // Don't reveal if email exists for security
        return res.status(200).json({ message: "If email exists, OTP will be sent" });
      }

      // Generate a 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      await storage.createPasswordReset(input.email, otp);

      // Send OTP via email
      try {
        await sendOtpEmail(input.email, otp);
      } catch (emailError) {
        console.error("Email sending failed:", emailError);
        // Still return success for security, but log the error
        return res.status(200).json({ message: "If email exists, OTP will be sent" });
      }

      res.json({ message: "If email exists, OTP has been sent" });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.post(api.auth.verifyOtp.path, async (req, res) => {
    try {
      const input = api.auth.verifyOtp.input.parse(req.body);

      const isValid = await storage.verifyOtp(input.email, input.otp);
      if (!isValid) {
        return res.status(401).json({ message: "Invalid or expired OTP" });
      }

      res.json({ message: "OTP verified successfully" });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.post(api.auth.resetPassword.path, async (req, res) => {
    try {
      const input = api.auth.resetPassword.input.parse(req.body);

      const isValid = await storage.verifyOtp(input.email, input.otp);
      if (!isValid) {
        return res.status(401).json({ message: "Invalid or expired OTP" });
      }

      const user = await storage.getUserByEmail(input.email);
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      const passwordHash = await hashPassword(input.password);
      await storage.updateUserPassword(user.id, passwordHash);
      await storage.deletePasswordReset(input.email);

      res.json({ message: "Password reset successfully" });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // Protected family member routes
  app.get(api.members.list.path, requireAuth, async (req, res) => {
    const members = await storage.getMembers(req.session.userId);
    res.json(members);
  });

  app.get(api.members.get.path, requireAuth, async (req, res) => {
    const member = await storage.getMember(Number(req.params.id), req.session.userId);
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }
    res.json(member);
  });

  app.post(api.members.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.members.create.input.parse(req.body);
      const member = await storage.createMember(req.session.userId, input);

      // Bidirectional spouse: if this member has a spouse, update the spouse within the same user scope.
      if (member.spouseId) {
        await storage.setSpouseId(member.spouseId, member.id, req.session.userId);
      }

      res.status(201).json(member);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.put(api.members.update.path, requireAuth, async (req, res) => {
    try {
      const input = api.members.update.input.parse(req.body);
      const memberId = Number(req.params.id);

      // Get the old member to check if spouse changed
      const oldMember = await storage.getMember(memberId, req.session.userId);
      if (!oldMember) {
        return res.status(404).json({ message: 'Member not found' });
      }

      const member = await storage.updateMember(memberId, req.session.userId, input);
      if (!member) {
        return res.status(404).json({ message: 'Member not found' });
      }

      // Bidirectional spouse sync
      const oldSpouseId = oldMember.spouseId;
      const newSpouseId = member.spouseId;

      if (oldSpouseId !== newSpouseId) {
        // Clear old spouse's link back to this member
        if (oldSpouseId) {
          await storage.setSpouseId(oldSpouseId, null, req.session.userId);
        }
        // Set new spouse's link to point to this member
        if (newSpouseId) {
          await storage.setSpouseId(newSpouseId, memberId, req.session.userId);
        }
      }

      res.json(member);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.members.delete.path, requireAuth, async (req, res) => {
    await storage.deleteMember(Number(req.params.id), req.session.userId);
    res.status(204).send();
  });

  // Removed automatic seeding - users must register and create members themselves

  return httpServer;
}
