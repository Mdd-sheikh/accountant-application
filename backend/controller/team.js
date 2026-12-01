import mongoose from "mongoose";
import bcrypt from "bcrypt";
import validator from "validator";
import { UserRegister } from "../models/User.js";
import { PlanError, assertCanAddMember, sendPlanError } from "../utils/plans.js";

const ROLES = ["admin", "staff", "viewer"];
const fail = (res, code, message) => res.status(code).json({ success: false, message });

const present = (u) => ({
  id: u._id, name: u.name, email: u.email, role: u.role, active: u.active !== false, createdAt: u.createdAt,
});

// owner / admin only (enforced in the router)
export const listTeam = async (req, res) => {
  try {
    const members = await UserRegister.find({ ownerId: req.user._id }).select("-password").sort({ createdAt: 1 });
    res.status(200).json({ success: true, members: members.map(present), owner: { name: req.user.name, email: req.user.email } });
  } catch (error) { fail(res, 500, error.message); }
};

export const addMember = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name?.trim()) return fail(res, 400, "Enter a name");
    if (!validator.isEmail(String(email || ""))) return fail(res, 400, "Enter a valid email address");
    if (!ROLES.includes(role)) return fail(res, 400, "Choose a role");
    if (String(password || "").length < 10) return fail(res, 400, "The password must be at least 10 characters");
    // admins cannot create other admins; only the owner can
    if (role === "admin" && req.role !== "owner") return fail(res, 403, "Only the owner can add an admin");

    const exists = await UserRegister.findOne({ email: email.toLowerCase() });
    if (exists) return fail(res, 409, "That email is already registered");

    await assertCanAddMember(req.user._id);

    const member = await UserRegister.create({
      name: name.trim(),
      email: email.toLowerCase(),
      password: await bcrypt.hash(password, 10),
      ownerId: req.user._id,
      role,
      active: true,
    });
    res.status(201).json({ success: true, member: present(member) });
  } catch (error) { if (error instanceof PlanError) return sendPlanError(res, error); fail(res, 500, error.message); }
};

export const updateMember = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid id");
    const member = await UserRegister.findOne({ _id: req.params.id, ownerId: req.user._id });
    if (!member) return fail(res, 404, "Team member not found");
    if (member.role === "admin" && req.role !== "owner") return fail(res, 403, "Only the owner can change an admin");

    const { role, active, name, password } = req.body;
    if (role !== undefined) {
      if (!ROLES.includes(role)) return fail(res, 400, "Choose a valid role");
      if (role === "admin" && req.role !== "owner") return fail(res, 403, "Only the owner can make someone an admin");
      member.role = role;
    }
    if (active !== undefined) member.active = !!active;
    if (name?.trim()) member.name = name.trim();
    if (password) {
      if (String(password).length < 10) return fail(res, 400, "The password must be at least 10 characters");
      member.password = await bcrypt.hash(password, 10);
    }
    await member.save();
    res.status(200).json({ success: true, member: present(member) });
  } catch (error) { fail(res, 500, error.message); }
};

export const removeMember = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid id");
    const member = await UserRegister.findOne({ _id: req.params.id, ownerId: req.user._id });
    if (!member) return fail(res, 404, "Team member not found");
    if (member.role === "admin" && req.role !== "owner") return fail(res, 403, "Only the owner can remove an admin");

    await member.deleteOne();
    res.status(200).json({ success: true, message: "Team member removed" });
  } catch (error) { fail(res, 500, error.message); }
};
