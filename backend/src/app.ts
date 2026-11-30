import express from "express"
import morgan from "morgan"
import cors from "cors"
import login from "./routes/login"
import register from "./routes/register"

const app = express()

//middleware
app.use(cors())
app.use(morgan("combined"))
app.use(express.json())
app.use(express.urlencoded({extended: true}))
app.use((req,res,next) => {
    console.log("====")
    console.log(req.method, req.path)
    next()
})


app.use("/",login)
app.use("/",register)

//routes

export default app
