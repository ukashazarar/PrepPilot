const multer= require("multer")

const upload=multer({
    storage:multer.memoryStorage(),
    fileFilter:(req,file,callback)=>{
        const isPdf = file.mimetype === "application/pdf" && /\.pdf$/i.test(file.originalname)
        if (!isPdf) {
            const error = new Error("Resume must be a PDF file.")
            error.code = "UNSUPPORTED_FILE_TYPE"
            return callback(error)
        }
        callback(null,true)
    },
    limits:{
        fileSize:5*1024*1024,
        files:1,
        fields:2
    }
})


module.exports=upload