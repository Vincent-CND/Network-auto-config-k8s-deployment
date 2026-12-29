import express from "express"
import morgan from "morgan"
import cors from "cors"
import login from "./routes/login"
import register from "./routes/register"
import info from "./routes/info"
import logout from "./routes/logout"
import refreshAccessToken from "./routes/refreshAccess"
import network from "./routes/network"
import device from "./routes/device"
import connection from "./routes/connection"
import configuration from "./routes/configuration"
import deployment from "./routes/deployment"
import helmet from "helmet"

const app = express()

//middleware
app.use(helmet())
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
app.use("/",logout)
app.use("/",refreshAccessToken)
app.use("/",network)
app.use("/",device)
app.use("/",connection)
app.use("/",configuration)
app.use("/",deployment)
//routes

export default app
