const mongoose =require("mongoose")

const blacklistTokenSchema=new mongoose.Schema({
    token:{
        type:String,
        required:[true,"Token is required to be added in Black list"]
    }
}, {
        timestamps:true
})

const tokenBlacklisModel =mongoose.model("blacklistToken",blacklistTokenSchema)

module.exports=tokenBlacklisModel

