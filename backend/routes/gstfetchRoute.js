import express from 'express';
import fetchGST from '../controller/gstfetch.js';
import auth from '../middleware/auth.js';

const Gstrouter = express.Router();

Gstrouter.get("/fetch/:gstin", auth, fetchGST); 

export default Gstrouter;