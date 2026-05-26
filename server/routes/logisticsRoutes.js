import express from "express";
import { checkPincodeServiceability } from "../services/logisticsService.js";

const router = express.Router();

router.get("/serviceability/:pincode", async (req, res) => {
  res.json(await checkPincodeServiceability(req.params.pincode));
});

export default router;
