import express from "express"
import morgan from "morgan"
import cors from "cors"
import login from "./routes/login"
import register from "./routes/register"
import info from "./routes/info"
import refresh from "./routes/refresh"
import logout from "./routes/logout"
import refreshAccessToken from "./routes/refreshAccess"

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
app.use("/",info)
app.use("/",refresh)
app.use("/",logout)
app.use("/",refreshAccessToken)

//routes

export default app
