import { Context, Next } from "koa"
import { State } from "@/schema/authorize"
import { ErrorCode, ServerError } from "@/utils/error"

export async function permission(ctx: Context, next: Next) {
    //访问任何/admin/users或/admin/settings的API都要求ADMIN权限
    if(ctx.path.startsWith("/admin/users") || ctx.path.startsWith("/admin/settings")) {
        const state: State = ctx.state
        const permissions = await state.getPermissions()
        if(!permissions.some(p => p.name === "ADMIN")) {
            throw new ServerError(403, ErrorCode.Forbidden, "Forbidden")
        }
    }

    //访问/admin/apps的API，一般要求ADMIN权限。对应应用的APP_ADMIN可以查看和修改应用本身、读取和轮换App Secret，以及管理该应用下的权限与用户。
    if(ctx.path.startsWith("/admin/apps")) {
        const state: State = ctx.state
        const permissions = await state.getPermissions()
        if(permissions.some(p => p.name === "ADMIN")) {
            //continue
        }else{
            const matcher = ctx.path.match(/^\/admin\/apps\/(?<appId>[^/]+)(?:\/(?<sub>permissions|users)(?:\/.*)?|\/(?<secret>secret))?$/)
            if(!matcher) {
                throw new ServerError(403, ErrorCode.Forbidden, "Forbidden")
            }
            const appId = matcher.groups!["appId"]
            const sub = matcher.groups!["sub"]
            const secret = matcher.groups!["secret"]
            const appSelf = !sub && !secret && (ctx.method === "GET" || ctx.method === "PATCH")
            const appSecret = secret && (ctx.method === "GET" || ctx.method === "PATCH")
            if(sub || appSecret || appSelf) {
                if(permissions.some(p => p.name === "ADMIN" || (p.name === "APP_ADMIN" && p.args["appId"] === appId))) {
                    //continue
                }else{
                    throw new ServerError(403, ErrorCode.Forbidden, "You are not APP_ADMIN of this app")
                }
            }else{
                throw new ServerError(403, ErrorCode.Forbidden, "You are not Admin of this app")
            }
        }
    }

    return await next()
}