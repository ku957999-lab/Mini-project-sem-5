const mongoose = require("mongoose")



async function connectToDB() {
try{


   
await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });

   console.log("Connect to Database")
}
catch(err){
  console.log(err)
}

}

module.exports = connectToDB