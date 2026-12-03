const mongoose =require("mongoose")

const userSchema =new mongoose.Schema({
    username:{
        type:String,
        unique:[true,"username already taken"],
        required :true,
    },
    email:{
        type:String,
        unique:[true,"Account Already Exists with this email address"], //sholud be uniqe
        required :true,
    },
    password:{
        type:String,
        required:true //necessary
    }
})

const usermodel=mongoose.model("users",userSchema)  //in users collection the user data will store

module.exports =usermodel





