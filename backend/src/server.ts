import app from "./app"
import {env} from "./config/env"

if(env.APP_ENV === "development"){
    app.listen(env.PORT, () => {
        console.log(`Server is listening to ${env.PORT}`)
    })
}
