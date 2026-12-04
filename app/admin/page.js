import { redirect } from 'next/navigation'

/**
 * 短地址：手机上输 /admin 就进后台（v52）。
 * 真正的面板地址由部署环境给：生产设 YEHANG_ADMIN_PATH=/proxy/qaqdmin；
 * 研发副本/开源模板不设，就回首页，不把任何人的后台入口写进代码。
 */
export const dynamic = 'force-dynamic'

export default function AdminPage() {
  redirect(process.env.YEHANG_ADMIN_PATH || '/')
}
