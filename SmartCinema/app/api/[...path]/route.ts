import {env} from 'cloudflare:workers'
import {handle} from '../../../server/api.mjs'
export const dynamic='force-dynamic'
export const GET=(r:Request)=>handle(r,env.DB)
export const POST=GET
