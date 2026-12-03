//it include all authentication related APIs

// const express =require("express")    these are same as below 2 lines wich is not commented
// const authRouter =express.Router()

const {Router} =require('express')
const authController =require("../controllers/auth.controller")

const authRouter=Router()
const authMiddleware = require("../middlewares/auth.middleware")


/**
 * @route POST /api/auth/register
 * @description Register a new user
 * @access public
 */

authRouter.post("/register",authController.registerUserController)  //   /register is a API. and check this api into postman by sending a post request with username,email,password in the body

/**
 * @route POST /api/auth/login
 * @description login user with email and password
 * @access Public
 */

authRouter.post("/login",authController.loginUserController)//   /login is a API same as above and check this api into postman by sending a post request with email,password in the body


/**
 * @rote GET /api/auth/logout
 * @description clear token from user cokkie and add the token in blacklist
 * @access Public
 */

authRouter.get("/logout",authController.logoutUserController)



/**
 * @route GET /api/auth/get-me
 * @description get the current logged in user detailes
 * @access private
 */
 
authRouter.get("/get-me", authMiddleware.authUser,authController.getMeController)


module.exports=authRouter