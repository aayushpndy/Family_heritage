import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.get(api.members.list.path, async (req, res) => {
    const members = await storage.getMembers();
    res.json(members);
  });

  app.get(api.members.get.path, async (req, res) => {
    const member = await storage.getMember(Number(req.params.id));
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }
    res.json(member);
  });

  app.post(api.members.create.path, async (req, res) => {
    try {
      const input = api.members.create.input.parse(req.body);
      const member = await storage.createMember(input);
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

  app.put(api.members.update.path, async (req, res) => {
    try {
      const input = api.members.update.input.parse(req.body);
      const member = await storage.updateMember(Number(req.params.id), input);
      if (!member) {
        return res.status(404).json({ message: 'Member not found' });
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

  app.delete(api.members.delete.path, async (req, res) => {
    await storage.deleteMember(Number(req.params.id));
    res.status(204).send();
  });

  // Seed data if empty
  const existing = await storage.getMembers();
  if (existing.length === 0) {
    console.log("Seeding database...");
    const father = await storage.createMember({
      firstName: "John",
      lastName: "Doe",
      gender: "male",
      birthDate: "1970-01-01",
      description: "Family patriarch",
      photoUrl: "https://randomuser.me/api/portraits/men/1.jpg"
    });
    const mother = await storage.createMember({
      firstName: "Jane",
      lastName: "Doe",
      gender: "female",
      birthDate: "1972-05-15",
      description: "Family matriarch",
      photoUrl: "https://randomuser.me/api/portraits/women/1.jpg",
      spouseId: father.id
    });
    // Update father with spouse
    await storage.updateMember(father.id, { spouseId: mother.id });
    
    await storage.createMember({
      firstName: "Alice",
      lastName: "Doe",
      gender: "female",
      birthDate: "1995-03-20",
      fatherId: father.id,
      motherId: mother.id,
      photoUrl: "https://randomuser.me/api/portraits/women/2.jpg"
    });
    
    await storage.createMember({
      firstName: "Bob",
      lastName: "Doe",
      gender: "male",
      birthDate: "1998-11-10",
      fatherId: father.id,
      motherId: mother.id,
      photoUrl: "https://randomuser.me/api/portraits/men/2.jpg"
    });
  }

  return httpServer;
}
