require("dotenv").config() //this variable is used all over the server
const app=require("./src/app")
const connectToDB=require("./src/config/database") //now connecting to DB using Database file path , using the function

connectToDB() //calling the function

const PORT =process.env.PORT || 3000;
app.listen(PORT,()=>{  
    console.log(`server is running on port ${PORT}`)
})