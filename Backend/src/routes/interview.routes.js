const express =require("express")
const authMiddleware=require("../middlewares/auth.middleware")
const interviewController=require("../controllers/interview.controller")
const upload =require("../middlewares/file.middleware")




const interviewRouter =express.Router()

/**
 * @rote POST /api/interview/
 * @description generate new interview report on the basis of user self Description , resume pdf ,job description
 * @access private
 * 
 */

interviewRouter.post("/",authMiddleware.authUser,upload.single("resume"),interviewController.generateInterviewReportController) //only logined user can give interview as acces is private


/**
 * @route GET/api/interview/report/:interviewId
 * @description get interivew report by interviewId
 * @access private
 */

interviewRouter.get("/report/:interviewId",authMiddleware.authUser,interviewController.getInterviewReportByIdController)

/**
 * @route GET/api/interview
 *  @description get all interview reports of logged in user
 * @access private
 */
interviewRouter.get("/",authMiddleware.authUser,interviewController.getallInterviewReportController)


/**
 * @route GET/api/interview/resume/pdf
 * @description generate resume pdf on the basis of user self desciption,resume,job description
 * @access private
 */
interviewRouter.post("/resume/pdf/:interviewReportId",authMiddleware.authUser,interviewController.generateResumePdfController)

module.exports=interviewRouter