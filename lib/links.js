import { getSiteConfig, siteName, siteUrl } from './site-config'

// 友链：名单在后台「友链」里加（mx-core 的 links 表），状态「通过」的才会上站。
// 这里只留本站自己那一张卡和换链的规矩——那两样是站的事，不该跟着名单走。
// 站名、地址、描述、规则全部来自 site.config.json。

export function getOwn() {
  const cfg = getSiteConfig()
  return {
    title: siteName('zh'),
    url: siteUrl(),
    desc: cfg.links?.desc || '',
    avatar: cfg.author?.avatar || '',
  }
}

export function getAsk() {
  const rules = getSiteConfig().links?.rules
  return { rules: Array.isArray(rules) ? rules.filter(Boolean) : [] }
}
