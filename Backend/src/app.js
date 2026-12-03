//used to initiate server and route and middlewire
const express=require('express')
const cookieParser=require("cookie-parser")
const cors = require("cors")

const app=express() //create a instance of server
app.use(express.json())
app.use(cookieParser())
app.use(cors({
    origin: [
        "http://localhost:5173",
        process.env.FRONTEND_URL
    ].filter(Boolean),
    credentials: true
}))



const authRouter=require("./routes/auth.routes")
const interviewRouter=require("./routes/interview.routes")

app.use("/api/auth",authRouter) //use prefix /api/auth to connect with APIs related to authentication
app.use("/api/interview" , interviewRouter)
module.exports=app

