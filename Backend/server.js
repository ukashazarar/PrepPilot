require("dotenv").config() //this variable is used all over the server
const app=require("./src/app")
const connectToDB=require("./src/config/database") //now connecting to DB using Database file path , using the function

connectToDB() //calling the function

app.listen(3000,()=>{  
    console.log("server is running on port 3000")
})