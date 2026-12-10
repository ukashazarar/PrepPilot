
const { z } = require("zod");
const { zodToJsonSchema } = require("zod-to-json-schema")
const puppeteer = require("puppeteer")


// ---------------- GROQ CONFIGURATION ----------------

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";


// ---------------- GROQ API HELPER ----------------

const callGroq = async (messages, responseFormat = null) => {
    try {
        const response = await fetch(
            "https://api.groq.com/openai/v1/chat/completions",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${GROQ_API_KEY}`,
                },
                body: JSON.stringify({
                    model: GROQ_MODEL,
                    messages,
                    ...(responseFormat && {
                        response_format: responseFormat,
                    }),
                    temperature: 0.7,
                }),
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error?.message || `Groq API error: ${response.status}`
            );
        }

        return data.choices[0].message.content;

    } catch (error) {
        console.error("Groq API Error:", error.message);
        throw error;
    }
};


// ---------------- ZOD VALIDATION SCHEMA ----------------

const interviewReportSchema = z.object({

    title: z.string(),

    matchScore: z.number().int().min(0).max(100),

    technicalQuestions: z.array(
        z.object({
            question: z.string(),
            intention: z.string(),
            answer: z.string()
        }).strict()
    ).min(5),

    behavioralQuestions: z.array(
        z.object({
            question: z.string(),
            intention: z.string(),
            answer: z.string()
        }).strict()
    ).min(5),

    skillGaps: z.array(
        z.object({
            skill: z.string(),
            severity: z.enum(["low", "medium", "high"])
        }).strict()
    ).min(3),

    preparationPlan: z.array(
        z.object({
            day: z.number().int().min(1).max(7),
            focus: z.string(),
            tasks: z.array(z.string()).min(2)
        }).strict()
    ).length(7)

}).strict();


// ---------------- GEMINI RESPONSE JSON SCHEMA ----------------

const geminiResponseSchema = {

    type: "object",

    properties: {

        title: {
            type: "string",
            description: "Actual job title from the job description."
        },

        matchScore: {
            type: "integer",
            minimum: 0,
            maximum: 100
        },

        technicalQuestions: {
            type: "array",
            minItems: 5,
            items: {
                type: "object",
                properties: {
                    question: { type: "string" },
                    intention: { type: "string" },
                    answer: { type: "string" }
                },
                required: ["question", "intention", "answer"],
                additionalProperties: false
            }
        },

        behavioralQuestions: {
            type: "array",
            minItems: 5,
            items: {
                type: "object",
                properties: {
                    question: { type: "string" },
                    intention: { type: "string" },
                    answer: { type: "string" }
                },
                required: ["question", "intention", "answer"],
                additionalProperties: false
            }
        },

        skillGaps: {
            type: "array",
            minItems: 3,
            items: {
                type: "object",
                properties: {
                    skill: { type: "string" },
                    severity: {
                        type: "string",
                        enum: ["low", "medium", "high"]
                    }
                },
                required: ["skill", "severity"],
                additionalProperties: false
            }
        },

        preparationPlan: {
            type: "array",
            minItems: 7,
            maxItems: 7,
            items: {
                type: "object",
                properties: {
                    day: {
                        type: "integer",
                        minimum: 1,
                        maximum: 7
                    },
                    focus: {
                        type: "string"
                    },
                    tasks: {
                        type: "array",
                        minItems: 2,
                        items: {
                            type: "string"
                        }
                    }
                },
                required: ["day", "focus", "tasks"],
                additionalProperties: false
            }
        }

    },

    required: [
        "title",
        "matchScore",
        "technicalQuestions",
        "behavioralQuestions",
        "skillGaps",
        "preparationPlan"
    ],

    additionalProperties: false
};


// ---------------- GENERATE INTERVIEW REPORT ----------------

async function generateInterviewReport({
    resume,
    selfDescription,
    jobDescription
}) {

    const prompt = `
You are an experienced technical interviewer and career advisor.

Analyze the following candidate information:

CANDIDATE RESUME:
${resume}

CANDIDATE SELF DESCRIPTION:
${selfDescription}

JOB DESCRIPTION:
${jobDescription}

Generate a personalized interview preparation report.

REQUIREMENTS:

1. Extract the actual job title.

2. Give a realistic match score between 0 and 100.

3. Generate at least 5 technical interview questions.

4. Generate at least 5 behavioral and HR interview questions.

5. Every question must be a separate OBJECT containing:
   - question
   - intention
   - answer

6. Identify at least 3 genuine skill gaps.
   Each gap must contain:
   - skill
   - severity (low, medium, high)

7. Generate EXACTLY 7 preparation days.

   You MUST return exactly 7 objects in preparationPlan.
   Each object must contain:
   - day: sequential integer from 1 to 7
   - focus: a specific preparation topic
   - tasks: at least 2 separate strings

   Do not return 5 or 6 days.
   Do not skip any day.
   Day numbers must be 1, 2, 3, 4, 5, 6, 7.

IMPORTANT:

- Follow the provided JSON response schema exactly.
- Do not return arrays of strings where arrays of objects are required.
- Never put question, intention and answer as separate array elements.
- Do not add extra properties.
- Do not invent candidate experience, skills or projects.
- Personalize answers using the candidate's actual information.
- Make answers detailed, practical and interview-ready.
- Return only the structured JSON response.
`;


    try {

        const response = await callGroq(
            [
                {
                    role: "user",
                    content: prompt
                }
            ],
            {
                type: "json_object"
            }
        );


        // Check whether Gemini returned a response
        if (!response) {
            throw new Error("Groq returned an empty response.");
        }


        // Convert JSON string into JavaScript object

        const generatedReport = JSON.parse(response);

        // Convert Groq snake_case keys to existing camelCase keys
        const normalizedReport = {
            title: generatedReport.jobTitle,
            matchScore: generatedReport.matchScore ?? generatedReport.match_score,

            technicalQuestions:
                generatedReport.technicalQuestions || generatedReport.technical_questions,

            behavioralQuestions:
                generatedReport.behavioralQuestions || generatedReport.behavioral_questions,

            skillGaps:
                generatedReport.skillGaps || generatedReport.skill_gaps,

            preparationPlan:
                generatedReport.preparationPlan || generatedReport.preparation_plan
        };

        // Validate normalized report
        const validatedReport =
            interviewReportSchema.parse(normalizedReport);


        //  Return only validated data
        return validatedReport;

    } catch (error) {

        console.error("Interview Report Generation Error:", error);

        throw error;

    }

}

/**
 * @description used to generate the pdf (AI-JSON-HTML-pupeteer-PDF) 
 */
async function generatePdfFromHtml(htmlContent) {
    const browser = await puppeteer.launch()
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: "load", timeout: 60000 })

    const pdfBuffer = await page.pdf({
        format: "A4", margin: {
            top: "15mm",
            bottom: "10mm",
            left: "10mm",
            right: "10mm"
        }
    })

    await browser.close()

    return pdfBuffer
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {

    const resumePdfSchema = z.object({
        html: z.string().optional().describe(
            "The HTML content of the resume in a complete HTML document."
        ),
        resume_html: z.string().optional().describe(
            "The HTML content of the resume in a complete HTML document."
        )
    });

    const prompt = `Create a professional, ATS-friendly resume in HTML using the
candidate's original resume, self-description and target job
description.

CANDIDATE INFORMATION:
Resume: ${resume}

Self Description: ${selfDescription}

Job Description: ${jobDescription}

IMPORTANT CONTENT RULES:
1. Preserve the candidate's actual qualifications, experience,
   projects, education and achievements.
2. Never invent companies, job titles, dates, certifications,
   degrees, skills, achievements or numerical results.
3. Tailor the wording and prioritize relevant skills according
   to the target job description.
4. Do not add skills just because they appear in the job
   description if the candidate has not demonstrated them.
5. Correct grammar and improve professional wording without
   changing the meaning.
6. Keep the resume concise, ideally 1-2 pages.

DESIGN REQUIREMENTS:
1. Create a modern, clean, professional resume.
2. Use a single-column layout for ATS compatibility.
3. Use consistent margins, padding, spacing and alignment.
4. Use professional typography with readable font sizes.
5. Use clear section headings and subtle divider lines.
6. Align dates consistently.
7. Use consistent bullet points and indentation.
8. Avoid excessive colors, decorative graphics, icons,
   tables, columns and unnecessary design elements.
9. Make the resume visually balanced and easy to scan.

RECOMMENDED SECTIONS (only when information is available):
- Candidate Name and Contact Information
- Professional Summary
- Technical Skills
- Work Experience / Internships
- Projects
- Education
- Certifications
- Achievements

HYPERLINK REQUIREMENTS:
1. Preserve every provided URL exactly.
2. Associate URLs with the correct GitHub, LinkedIn, portfolio
   or other corresponding text.
3. Use HTML anchor tags:
   <a href="URL">Display Text</a>
4. Never invent, modify or replace an existing URL.
5. Ensure all hyperlinks remain clickable in the final PDF.

ATS REQUIREMENTS:
1. Use semantic HTML elements such as h1, h2, p, ul, li and a.
2. Keep the reading order logical.
3. Do not put important text inside images or graphics.
4. Avoid complex layouts and unnecessary HTML elements.
5. Use selectable text rather than images of text.

HTML REQUIREMENTS:
1. Return a complete HTML document.
2. Include professional CSS inside a style tag.
3. Include print-friendly CSS for A4 paper.
4. Use appropriate page margins and prevent awkward section breaks.
5. Ensure the HTML renders correctly in Chromium/Puppeteer.
6. Do not include Markdown fences or explanations.

Return only the JSON object matching the provided response schema.`



    let response;
    const maxRetries = 3;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            response = await callGroq(
                [
                    {
                        role: "user",
                        content: prompt
                    }
                ],
                {
                    type: "json_object"
                }
            );

            break;

        } catch (error) {
            console.error(`Groq attempt ${attempt} failed:`, error.message);

            if (attempt === maxRetries) {
                throw new Error(
                    "Resume generation is temporarily unavailable. Please try again later."
                );
            }

            await new Promise(resolve =>
                setTimeout(resolve, attempt * 2000)
            );
        }
    }



    // Parse Groq response
    let jsonContent;

    try {
        jsonContent = JSON.parse(response || "{}");

        // Validate response structure
        jsonContent = resumePdfSchema.parse(jsonContent);

    } catch (error) {
        console.error("Invalid Groq JSON response:", error.message);
        throw new Error("AI returned an invalid resume response.");
    }


    // Support both HTML field names
    const htmlContent = jsonContent.html || jsonContent.resume_html;

    // Validate HTML
    if (typeof htmlContent !== "string" || !htmlContent.trim()) {
        console.error("Invalid HTML received from Groq:", jsonContent);
        throw new Error(
            "AI could not generate valid resume HTML. Please try again."
        );
    }

    // Generate PDF
    const pdfBuffer = await generatePdfFromHtml(htmlContent);

    return pdfBuffer;

}

module.exports = { generateInterviewReport, generateResumePdf }