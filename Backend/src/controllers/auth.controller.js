const usermodel =require("../models/user.model")
const bcrypt=require("bcryptjs") //used to hash the password before storing in DB
const jwt=require("jsonwebtoken") //used to generate token for user after login or register
const tokenBlacklisModel=require("../models/blacklist.model")



/**
 * @name registerUserController
 * @description register a new user,expects username,email,password in the request body
 * @access public 
 */
async function registerUserController(req,res) {
    const {username,email,password}=req.body

    if(!username || !email || !password){ //if any of the field is missing then return error
        return res.status(400).json({
            message:"please provide username,email and password"
        })
    }
    const isUserAlreadyExists=await usermodel.findOne({ //check if user already exists with the same username or email
        $or:[{username},{email}] //check for existing username or email 
    })

    if(isUserAlreadyExists){ //if user already exists then return error
        return res.status(400).json({
            message:"username or email already exists"
        })
    }

    const hash=await bcrypt.hash(password,10)//hash the password before storing in DB, 10 is the salt rounds

    const user=await usermodel.create({ //create a new user object
        username,
        email,
        password:hash //store the hashed password in DB
    })


    const token =jwt.sign( //generate a token for the user after successful registration
        {id:user._id,username:user.username},//payload of the token
        process.env.JWT_SECRET,//secret key to sign the token
        {expiresIn:"1d"}//token will expire in 1 day
    
    )

    res.cookie("token", token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: 24 * 60 * 60 * 1000
})//set the token in the cookie

    res.status(201).json({ //return the user data and token to the client
        message:"user registered successfully",
        user:{
            id:user._id,//return the user id
            username:user.username,
            email:user.email
        }
    })
console.log("Registration Data:", req.body);
    
}

/**
 * @name loginUserController
 * @description login a user,expects email,password in the request body
 * @access public
 */

async function loginUserController(req,res){
    const{email,password}=req.body
    const user=await usermodel.findOne({email})//find the user with the given email

    if(!user){ //if user not found then return error
        return res.status(400).json({
            message:"Invalid email or password"
        })
    }

    const isPasswordValid=await bcrypt.compare(password,user.password)//checking for password

        if(!isPasswordValid){ //if password is wrong return error
            return res.status(400).json({
                message:"Invald email or Password"
            })
        }

    const token =jwt.sign( //generate a token for the user after successful login
        {id:user._id,username:user.username},
        process.env.JWT_SECRET,
        {expiresIn:"1d"}
        
    ) 

    res.cookie("token", token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: 24 * 60 * 60 * 1000
}) // returning to cookies
    res.status(200).json({
        message:"user Logged In Successfully",
        user:{  //sending user data also
            id:user._id,
            username:user.username,
            email:user.email
        }
    })

    console.log("Login Data:", req.body);
    
}

/**
 * 
 * @name  logoutUserController
 * @description clear token from user cokkie and add the token in blacklist
 * @access public
 */
async function logoutUserController(req,res) {//logout user by clearing the token from cookies and adding the token to blacklist
     const token = req.cookies.token
    if (token){
        await tokenBlacklisModel.create({token})
    }

    res.clearCookie("token", {
    httpOnly: true,
    secure: true,
    sameSite: "none"
})//clear the token from cookies

    res.status(200).json({
        message:"User logged out successfully"
    })

    
}


/**
 * 
 * @name getMeController
 * @description get the current logged in user detailes. 
 * @access private
 */
async function getMeController(req,res){ //get the current logged in user detailes from the token

    const user = await usermodel.findById(req.user.id)//find the user with the given id from the token


    res.status(200).json({ //return the user data to the client
        message:"User data Fatched Successfully",
        user:{
            id: user._id,
            username:user.username,
            email:user.email

        }
    })


}


module.exports={
    registerUserController,
    loginUserController,
    logoutUserController,
    getMeController
}