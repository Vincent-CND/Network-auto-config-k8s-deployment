import express from "express"
import morgan from "morgan"
import cors from "cors"

const app = express()

//middleware
app.use(cors())
app.use(morgan("combined"))
app.use(express.json())
app.use(express.urlencoded({extended: true}))
app.use((req,res,next) => {
    console.log(req,res)
    next()
})

//routes

export default app
