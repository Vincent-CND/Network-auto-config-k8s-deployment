import "dotenv/config"

export const env = {
    PORT: process.env.PORT || 3000,
    ACCESS_TOKEN: process.env.ACCESS_TOKEN,
    REFRESH_TOKEN: process.env.REFRESH_TOKEN
}



