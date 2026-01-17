import { Router } from "express";
import registerUserController from "../controllers/registerUserController.js";
import uploadFile from "../../../middlewares/multer.js"
import deleteImageController from "../controllers/deleteImage.js";
import loginUserController from "../controllers/loginUserController.js";

const router = Router();

router.post("/register",uploadFile, registerUserController);
router.post('/login', loginUserController);
router.post('/deleteImage', deleteImageController);

export default router;