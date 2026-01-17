import mongoose from "mongoose";
const authSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    profileImageUrl: { type: String, required: false },
    createdAt: { type: Date, default: Date.now }
});
const AuthModel = mongoose.model("User", authSchema);
export default AuthModel;