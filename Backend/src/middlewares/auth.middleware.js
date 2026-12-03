const jwt = require("jsonwebtoken")
const authRouter = require("../routes/auth.routes")
const tokenBlacklisModel=require("../models/blacklist.model")



async function authUser(req,res,next){//middleware to authenticate the user

    const token =req.cookies.token

    if(!token){//if token is not provided in the request
        return res.status(401).json({
            message:"Token not provided."
        })
    } 

    const isTokenBlacklisted= await tokenBlacklisModel.findOne({
        token
    })

    if(isTokenBlacklisted){
        return res.status(401).json({
            message:"token is Invalid"
        })
    }

    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET)//verify the token with the secret key and decode the payload
        req.user=decoded

        next()

    } catch(err){
        return res.status(401).json({
            message:"Invalid token."
        })
    }


}

module.exports={authUser}//export the middleware function to be used in other files