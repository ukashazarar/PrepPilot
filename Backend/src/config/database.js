const mongoose=require("mongoose") //monose is a mongodb module w importing here


async function connectToDB() { //function to cnnect DB to server

    try{
    await mongoose.connect(process.env.MONGO_URI)

    console.log("connected to DataBase")
    }
    catch(err){
        console.log(err)
    }
}

module.exports = connectToDB  //exporting the function