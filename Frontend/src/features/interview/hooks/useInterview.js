import { getAllInterviewReports, generateInterviewReport, getInterviewReportById, generateResumePdf } from "../services/interview.api"
import { useCallback, useContext, useState } from "react"
import { InterviewContext } from "../interview.context"

const getRequestError = (requestError, fallback) =>
    requestError?.response?.data?.message || fallback

export const useInterview = () => {
    const context = useContext(InterviewContext)

    if (!context) {
        throw new Error("useInterview must be used within an InterviewProvider")
    }

    const { loading, setLoading, report, setReport, reports, setReports } = context
    const [error, setError] = useState("")
    const generateReport = async ({ jobDescription, selfDescription, resumeFile }) => {
        setLoading(true)
        setError("")
        try {
            const response = await generateInterviewReport({ jobDescription, selfDescription, resumeFile })
            if (!response?.interviewReport?._id) {
                throw new Error("The generated report could not be loaded.")
            }
            setReport(response.interviewReport)
            return response.interviewReport
        } catch (requestError) {
            setError(getRequestError(requestError, "Could not generate the interview plan. Please try again."))
            return null
        } finally {
            setLoading(false)
        }
    }

    const getReportById = useCallback(async (interviewId) => {
        setLoading(true)
        setError("")
        setReport(null)
        try {
            const response = await getInterviewReportById(interviewId)
            if (!response?.interviewReport) {
                throw new Error("The interview plan could not be loaded.")
            }
            setReport(response.interviewReport)
            return response.interviewReport
        } catch (requestError) {
            setError(getRequestError(requestError, "Could not load this interview plan. Please try again."))
            return null
        } finally {
            setLoading(false)
        }
    }, [setError, setLoading, setReport])

    const getReports = useCallback(async () => {
        setLoading(true)
        setError("")
        try {
            const response = await getAllInterviewReports()
            if (!Array.isArray(response?.interviewReports)) {
                throw new Error("Interview plans could not be loaded.")
            }
            setReports(response.interviewReports)
            return response.interviewReports
        } catch (requestError) {
            setError(getRequestError(requestError, "Could not load your interview plans. Please try again."))
            return null
        } finally {
            setLoading(false)
        }
    }, [setError, setLoading, setReports])

    const getResumePdf = async (interviewReportId) => {
        setLoading(true)
        setError("")
        try {
            const response = await generateResumePdf({ interviewReportId })
            const url = window.URL.createObjectURL(new Blob([response], { type: "application/pdf" }))
            const link = document.createElement("a")
            link.href = url
            link.setAttribute("download", `resume_${interviewReportId}.pdf`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)
        } catch (requestError) {
            setError(getRequestError(requestError, "Could not download the resume. Please try again."))
        } finally {
            setLoading(false)
        }
    }

    return { loading, report, reports, error, generateReport, getReportById, getReports, getResumePdf }
}
