import path from "path"
import { Context } from "koa"
import { getSignedUrl } from "@/utils/oss"
import { ErrorCode, ServerError } from "@/utils/error"

export async function getAvatar(ctx: Context) {
    const { type, filename } = ctx.params
    const objectName = path.posix.normalize(`avatar/${type}/${filename}`)
    const prefix = `avatar/${type}/`
    if((type !== "user" && type !== "app") || !/^[\w.+-]+$/.test(filename) || filename.includes("..") || !objectName.startsWith(prefix)) {
        throw new ServerError(400, ErrorCode.InvalidParameter, "Invalid avatar path")
    }

    const url = await getSignedUrl(objectName)

    ctx.redirect(url)
}
