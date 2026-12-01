import express from 'express'
import auth, { requireRole } from '../middleware/auth.js'
import { listTeam, addMember, updateMember, removeMember } from '../controller/team.js'

const teamRouter = express.Router()

// only the owner and admins manage the team
teamRouter.use(auth, requireRole("owner", "admin"));

teamRouter.get("/list", listTeam);
teamRouter.post("/add", addMember);
teamRouter.put("/update/:id", updateMember);
teamRouter.delete("/remove/:id", removeMember);

export default teamRouter;
