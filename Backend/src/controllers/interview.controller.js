const pdfParse=require("pdf-parse")
const {generateInterviewReport, generateResumePdf}=require("../services/ai.service")
const interviewReportModel =require("../models/interviewReport.model")

/**
 * @description controller to generate report based on user self description ,resume,job description
 */

async function generateInterviewReportController(req,res) {
const {selfDescription, jobDescription} = req.body
const hasResume = Boolean(req.file)
if (typeof jobDescription !== "string" || !jobDescription.trim()) {
    return res.status(400).json({ message: "Please provide a job description." })
}
if (typeof selfDescription !== "string" || (!selfDescription.trim() && !hasResume)) {
    return res.status(400).json({ message: "Please provide a self-description or upload a PDF resume." })
}

let resumeText = ""
if (hasResume) {
    if (req.file.buffer.subarray(0, 5).toString() !== "%PDF-") {
        return res.status(400).json({ message: "The uploaded file is not a valid PDF." })
    }

    try {
        const resumeContent = await (new pdfParse.PDFParse(Uint8Array.from(req.file.buffer))).getText()
        resumeText = resumeContent.text
    } catch {
        return res.status(400).json({ message: "The uploaded PDF could not be read." })
    }
}

const interviewReportByAi=await generateInterviewReport({
    resume:resumeText,
    selfDescription: selfDescription.trim(),
    jobDescription: jobDescription.trim()
})

const interviewReport=await interviewReportModel.create({
    user:req.user.id,
    resume:resumeText,
    selfDescription: selfDescription.trim(),
    jobDescription: jobDescription.trim(),
    ...interviewReportByAi
}) 

res.status(201).json({
    message:"Interview report generated successfully.",
    interviewReport
})



}
/**
 * @description controller to get interview report by interviewId 
 */
async function getInterviewReportByIdController(req,res) {
    const {interviewId} =req.params

    const interviewReport =await interviewReportModel.findOne({_id: interviewId,user:req.user.id})

    if(!interviewReport) {
        return res.status(404).json({
            message:"Interview report not found."
        })
    }

    res.status(200).json({
        message:"Interview report fetched successfully.",
        interviewReport
    })
    
}
/**
 * @description controller to get all interview report of logged in user.
 */

async function getallInterviewReportController(req,res) {
    const interviewReports = await interviewReportModel.find({ user: req.user.id }).sort({ createdAt: -1 }).select("-resume -selfDescription -jobDescription -__v -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan")
    res.status(200).json({
        message:"Interview reports fetched successfully",
        interviewReports
    })

    
}

/**
 * Controller to generate resume PDF based on user self description ,resume,job Description.
 * 
 */
async function generateResumePdfController(req, res) {
    const { interviewReportId } = req.params

    const interviewReport = await interviewReportModel.findOne({
        _id: interviewReportId,
        user: req.user.id
    })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    const { resume, jobDescription, selfDescription } = interviewReport

    const pdfBuffer = await generateResumePdf({ resume, jobDescription, selfDescription })

    res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`
    })

    res.send(pdfBuffer)
}




module.exports={generateInterviewReportController, getInterviewReportByIdController, getallInterviewReportController,generateResumePdfController}