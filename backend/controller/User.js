import mongoose from "mongoose";
import bcrypt from 'bcrypt'
import { UserRegister } from "../models/User.js";
import jwt from "jsonwebtoken";
import validator from 'validator'





export const Registration = async (req, res) => {
    try {
        const { name, email, password, companyName, gstNumber } = req.body;

        // Email validation
        if (!validator.isEmail(email)) {
            return res.status(400).json({
                message: "Invalid email address",
                success: false
            });
        }

        // Password strength
        if (password.length < 10) {
            return res.status(400).json({
                message: "Password must be at least 10 characters",
                success: false
            });
        }

        // Existing user
        const exists = await UserRegister.findOne({ email: email.toLowerCase() });
        if (exists) {
            return res.status(409).json({
                message: "Email already registered",
                success: false
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const newUser = await UserRegister.create({
            name,
            email: email.toLowerCase(),
            password: hashedPassword,
            companyName,
            gstNumber
        });

        // Token
        const token = jwt.sign(
            { userId: newUser._id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.status(201).json({
            message: "User registered successfully",
            success: true,
            token,
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email
            }
        });

    } catch (error) {
        res.status(500).json({
            message: error.message,
            success: false
        });
    }
};
// for login user

export const Login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await UserRegister.findOne({
            email: String(email || "").toLowerCase()
        });

        if (user && user.active === false) {
            return res.status(403).json({
                message: "Your access has been switched off by the account owner",
                success: false
            });
        }

        if (!user) {
            return res.status(404).json({
                message: "Email not registered",
                success: false
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({
                message: "Incorrect password",
                success: false
            });
        }

        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "7h" }
        );

        res.status(200).json({
            message: "Login successful",
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.ownerId ? user.role : "owner"
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Login failed",
            success: false
        });
    }
};


// get all data 

export const GetUser = async (req, res) => {
    try {

        // the person logged in (for a team member that is not the account owner)
        const user = await UserRegister.findById(req.actor?._id || req.userId).select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found",
                success: false
            });
        }

        const data = user.toObject();
        data.role = req.role || "owner";
        if (user.ownerId) data.workspace = req.user.name;     // whose books they work in

        res.status(200).json({
            message: "User fetched successfully",
            success: true,
            data
        });

    } catch (error) {
        res.status(500).json({
            message: "Something went wrong",
            success: false
        });
    }
};





// update own name
export const UpdateProfile = async (req, res) => {
    try {
        const name = String(req.body.name || "").trim();
        if (!name) return res.status(400).json({ success: false, message: "Enter your name" });
        if (name.length > 80) return res.status(400).json({ success: false, message: "Name is too long" });

        const user = await UserRegister.findByIdAndUpdate(req.actor._id, { name }, { new: true }).select("-password");
        res.status(200).json({ success: true, message: "Profile updated", data: user });
    } catch (error) {
        res.status(500).json({ success: false, message: "Something went wrong" });
    }
};

// change own password
export const ChangePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (String(newPassword || "").length < 10) {
            return res.status(400).json({ success: false, message: "The new password must be at least 10 characters" });
        }

        const user = await UserRegister.findById(req.actor._id);
        const ok = await bcrypt.compare(String(currentPassword || ""), user.password);
        if (!ok) return res.status(401).json({ success: false, message: "Your current password is not correct" });

        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();
        res.status(200).json({ success: true, message: "Password changed" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Something went wrong" });
    }
};
