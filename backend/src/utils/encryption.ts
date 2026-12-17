import crypto from "node:crypto";
import { env } from "../config/env";

const key = Buffer.from(env.SSH_ENCRYPTION_KEY, "hex");

export const encryptPassword = (password: string): string => {
    const iv = crypto.randomBytes(12);

    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

    const encrypted = Buffer.concat([
        cipher.update(password, "utf8"),
        cipher.final()
    ]);

    const authTag = cipher.getAuthTag();

    return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
};

export const decryptPassword = (data: string): string => {
    const [iv, authTag, encrypted] = data.split(":");

    const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        key,
        Buffer.from(iv, "hex")
    );

    decipher.setAuthTag(Buffer.from(authTag, "hex"));

    return Buffer.concat([
        decipher.update(Buffer.from(encrypted, "hex")),
        decipher.final()
    ]).toString("utf8");
};