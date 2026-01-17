import { Router } from "express";
import createPkgController from "../controllers/createPkgController.js";
import getAllPackagesController from "../controllers/getAllPackagesController.js";
import updatePackageController from "../controllers/updatePackageController.js";
import deletePackageController from "../controllers/deletePackageController.js";
import getAllUsersController from "../controllers/getAllUsersController.js";
import updateUserController from "../controllers/updateUserController.js";
import deleteUserController from "../controllers/deleteUserController.js";
import getDashboardStatsController from "../controllers/getDashboardStatsController.js";
import getEmailAnalyticsController from "../controllers/getEmailAnalyticsController.js";
import getAllContactsController from "../controllers/getAllContactsController.js";
import updateContactStatusController from "../controllers/updateContactStatusController.js";

const router = Router();

// Package Routes
router.post("/admin/packages", createPkgController);
router.get("/admin/packages", getAllPackagesController);
router.put("/admin/packages/:id", updatePackageController);
router.delete("/admin/packages/:id", deletePackageController);

// User Management Routes
router.get("/admin/users", getAllUsersController);
router.put("/admin/users/:id", updateUserController);
router.delete("/admin/users/:id", deleteUserController);

// Dashboard Stats Routes
router.get("/admin/dashboard/stats", getDashboardStatsController);

// Email Analytics Routes
router.get("/admin/analytics/emails", getEmailAnalyticsController);

// Contact Submissions Routes
router.get("/admin/contacts", getAllContactsController);
router.put("/admin/contacts/:id", updateContactStatusController);

export default router;