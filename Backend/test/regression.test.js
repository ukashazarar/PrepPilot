const assert = require("node:assert/strict")
const Module = require("node:module")
const { Readable } = require("node:stream")
const test = require("node:test")

function loadWithMocks(modulePath, mocks) {
    const resolvedPath = require.resolve(modulePath)
    const originalLoad = Module._load
    Module._load = function (request, parent, isMain) {
        if (parent?.filename === resolvedPath && Object.hasOwn(mocks, request)) {
            return mocks[request]
        }
        return originalLoad.call(this, request, parent, isMain)
    }

    try {
        delete require.cache[resolvedPath]
        return require(resolvedPath)
    } finally {
        Module._load = originalLoad
    }
}

function responseRecorder() {
    return {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code
            return this
        },
        json(body) {
            this.body = body
            return this
        },
        cookie() {
            return this
        }
    }
}

test("PDF download lookup is constrained to the authenticated user", async () => {
    let lookup
    let pdfGenerated = false
    const controller = loadWithMocks("../src/controllers/interview.controller.js", {
        "pdf-parse": {},
        "../services/ai.service": {
            generateInterviewReport: async () => ({}),
            generateResumePdf: async () => {
                pdfGenerated = true
            }
        },
        "../models/interviewReport.model": {
            findOne: async (query) => {
                lookup = query
                return null
            }
        }
    })
    const res = responseRecorder()

    await controller.generateResumePdfController({
        params: { interviewReportId: "report-id" },
        user: { id: "user-id" }
    }, res)

    assert.deepEqual(lookup, { _id: "report-id", user: "user-id" })
    assert.equal(res.statusCode, 404)
    assert.equal(pdfGenerated, false)
})

test("report generation supports self-description without a resume", async () => {
    let aiInput
    let savedReport
    class PDFParse {
        async getText() {
            throw new Error("PDF parser should not be called without a file")
        }
    }
    const controller = loadWithMocks("../src/controllers/interview.controller.js", {
        "pdf-parse": { PDFParse },
        "../services/ai.service": {
            generateInterviewReport: async (input) => {
                aiInput = input
                return { title: "Engineer" }
            },
            generateResumePdf: async () => Buffer.from("")
        },
        "../models/interviewReport.model": {
            create: async (report) => {
                savedReport = report
                return report
            }
        }
    })
    const res = responseRecorder()

    await controller.generateInterviewReportController({
        body: { jobDescription: "Role details", selfDescription: "Candidate details" },
        user: { id: "user-id" }
    }, res)

    assert.equal(res.statusCode, 201)
    assert.equal(aiInput.resume, "")
    assert.equal(aiInput.selfDescription, "Candidate details")
    assert.equal(savedReport.resume, "")
})

test("report generation rejects missing candidate details before calling AI", async () => {
    let aiCalled = false
    const controller = loadWithMocks("../src/controllers/interview.controller.js", {
        "pdf-parse": {},
        "../services/ai.service": {
            generateInterviewReport: async () => {
                aiCalled = true
                return {}
            },
            generateResumePdf: async () => Buffer.from("")
        },
        "../models/interviewReport.model": { create: async () => ({}) }
    })
    const res = responseRecorder()

    await controller.generateInterviewReportController({
        body: { jobDescription: "Role details", selfDescription: "  " },
        user: { id: "user-id" }
    }, res)

    assert.equal(res.statusCode, 400)
    assert.equal(aiCalled, false)
})

test("successful login does not log the authentication request body", async () => {
    const controller = loadWithMocks("../src/controllers/auth.controller.js", {
        "../models/user.model": {
            findOne: async () => ({ _id: "user-id", username: "candidate", password: "hash" })
        },
        bcryptjs: { compare: async () => true },
        jsonwebtoken: { sign: () => "signed-token" },
        "../models/blacklist.model": { create: async () => ({}) }
    })
    const res = responseRecorder()
    const originalLog = console.log
    const logs = []
    console.log = (...args) => logs.push(args)

    try {
        await controller.loginUserController({
            body: { email: "candidate@example.test", password: "test-password" }
        }, res)
    } finally {
        console.log = originalLog
    }

    assert.equal(res.statusCode, 200)
    assert.deepEqual(logs, [])
})

test("Groq report response maps title and rejects malformed output safely", async () => {
    const service = require("../src/services/ai.service.js")
    const originalFetch = global.fetch
    const originalError = console.error
    console.error = () => {}

    const validReport = {
        title: "Engineer",
        matchScore: 80,
        technicalQuestions: Array.from({ length: 5 }, () => ({
            question: "Question", intention: "Intent", answer: "Answer"
        })),
        behavioralQuestions: Array.from({ length: 5 }, () => ({
            question: "Question", intention: "Intent", answer: "Answer"
        })),
        skillGaps: Array.from({ length: 3 }, () => ({ skill: "Skill", severity: "low" })),
        preparationPlan: Array.from({ length: 7 }, (_, index) => ({
            day: index + 1, focus: "Focus", tasks: ["Task one", "Task two"]
        }))
    }

    try {
        global.fetch = async () => ({
            ok: true,
            json: async () => ({ choices: [{ message: { content: JSON.stringify(validReport) } }] })
        })
        const result = await service.generateInterviewReport({
            resume: "",
            selfDescription: "Candidate details",
            jobDescription: "Role details"
        })
        assert.equal(result.title, "Engineer")

        global.fetch = async () => ({
            ok: true,
            json: async () => ({ choices: [{ message: { content: JSON.stringify({ title: "Engineer" }) } }] })
        })
        await assert.rejects(
            service.generateInterviewReport({
                resume: "",
                selfDescription: "Candidate details",
                jobDescription: "Role details"
            }),
            { message: "The interview report could not be generated. Please try again." }
        )
    } finally {
        global.fetch = originalFetch
        console.error = originalError
    }
})

function uploadFile({ filename, mimetype, content }) {
    const boundary = "----preppilot-test-boundary"
    const body = Buffer.concat([
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="resume"; filename="${filename}"\r\nContent-Type: ${mimetype}\r\n\r\n`),
        content,
        Buffer.from(`\r\n--${boundary}--\r\n`)
    ])
    const req = Readable.from(body)
    req.headers = {
        "content-type": `multipart/form-data; boundary=${boundary}`,
        "content-length": String(body.length)
    }
    req.method = "POST"

    return new Promise((resolve, reject) => {
        const upload = require("../src/middlewares/file.middleware.js")
        upload.single("resume")(req, {}, (error) => {
            if (error) {
                resolve(error)
            } else {
                resolve(req.file)
            }
        })
        req.on("error", reject)
    })
}

test("resume upload accepts PDF and rejects unsupported file types", async () => {
    const pdf = await uploadFile({
        filename: "resume.pdf",
        mimetype: "application/pdf",
        content: Buffer.from("%PDF-test")
    })
    assert.equal(pdf.originalname, "resume.pdf")

    const docx = await uploadFile({
        filename: "resume.docx",
        mimetype: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        content: Buffer.from("not a PDF")
    })
    assert.equal(docx.code, "UNSUPPORTED_FILE_TYPE")
})

test("resume upload enforces the 5 MB limit", async () => {
    const tooLarge = await uploadFile({
        filename: "resume.pdf",
        mimetype: "application/pdf",
        content: Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(5 * 1024 * 1024)])
    })
    assert.equal(tooLarge.code, "LIMIT_FILE_SIZE")
})
