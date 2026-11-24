import express from "express"
import dotenv from "dotenv"
import morgan from "morgan"
import cors from "cors"

dotenv.config()

const app = express()
const port = process.env.PORT || 3000

app.use(cors())
app.use(morgan("combined"))
app.use(express.json())
app.use(express.urlencoded({extended: true}))
app.use((req,res,next) => {
    console.log(req,res)
    next()
})


app.listen(port,() => {
    console.log(`Server is listening to port ${port}`);
})