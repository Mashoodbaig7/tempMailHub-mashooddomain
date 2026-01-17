import express from "express";
import helmet from "helmet";
import routes from "./src/routes/index.js";
import dbConnect from "./src/config/db.js";
import cookieParser from 'cookie-parser';
import cors from "cors";

import { ENV } from "./src/constants/index.js";

const app = express();
app.use(helmet());
app.use(express.json());
app.use(cookieParser(ENV.COOKIE_SECRET));

const PORT = ENV.PORT || 8080;

app.use(cors({
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
}));
dbConnect();

app.get("/", (req, res) => {
    res.send("Hello World!");
})

app.use("/", routes);


app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});