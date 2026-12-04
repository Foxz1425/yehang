import PageHead from '../../components/page-head'
import StatsOptout from '../../components/stats-optout'
import { isOn } from '../../lib/site-config'

export const metadata = {
  title: '统计说明',
  robots: { index: false, follow: false },
}

// 四语各一份；语言层（components/site-lang.js 的 applyArticle）按 data-lang-body 切。
// 统计是可选集成：没在 site.config.json 里配 Umami 时，站点不加载任何统计脚本。
const BODIES = {
  zh: (
    <>
      <p>这个站没有广告，也没有第三方追踪。访问统计是可选项：站长配了 Umami，才会加载一个统计脚本；没配就什么都不加。</p>
      <p>统计只记页面路径、来源站、UTM 标记、浏览器 / 系统 / 设备与粗略地区；不记留言正文、邮箱和输入框内容，不存完整 IP，不做会话录像或跨站追踪。</p>
      <p>不想被记：点下面的按钮，这台浏览器就不再上报；换一台设备要重设，再点一次恢复。</p>
    </>
  ),
  en: (
    <>
      <p>This site has no ads and no third-party tracking. Analytics is optional: a script is loaded only if the owner configured Umami; otherwise nothing is added.</p>
      <p>Analytics records only the page path, referring site, UTM tags, browser / OS / device and a rough region. It does not record comment text, email addresses or form input, does not store full IP addresses, and does not record sessions or track you across sites.</p>
      <p>To opt out, press the button below: this browser stops reporting. Set it again on another device; press again to opt back in.</p>
    </>
  ),
  ja: (
    <>
      <p>このサイトには広告も第三者追跡もありません。計測は任意で、Umami を設定したときだけスクリプトを読み込みます。設定がなければ何も追加しません。</p>
      <p>記録するのはページのパス、参照元、UTM タグ、ブラウザ / OS / 端末、おおよその地域だけです。コメント本文、メールアドレス、入力欄の内容は記録せず、IP アドレス全体も保存しません。セッション録画やサイトをまたぐ追跡も行いません。</p>
      <p>記録されたくない場合は下のボタンを押してください。このブラウザは送信しなくなります。別の端末ではもう一度設定してください。</p>
    </>
  ),
  ko: (
    <>
      <p>이 사이트에는 광고도, 제3자 추적도 없습니다. 통계는 선택 사항이며, Umami를 설정한 경우에만 스크립트를 불러옵니다. 설정이 없으면 아무것도 추가하지 않습니다.</p>
      <p>기록하는 것은 페이지 경로, 참조 사이트, UTM 태그, 브라우저 / OS / 기기, 대략적인 지역뿐입니다. 댓글 본문, 이메일 주소, 입력란 내용은 기록하지 않고 전체 IP 주소도 저장하지 않습니다. 세션 녹화나 사이트 간 추적도 하지 않습니다.</p>
      <p>기록되지 않게 하려면 아래 버튼을 누르세요. 이 브라우저는 더 이상 보내지 않습니다. 다른 기기에서는 다시 설정해야 합니다.</p>
    </>
  ),
}

export default function PrivacyPage() {
  return (
    <section className="page">
      <PageHead title="统计说明" lead="这一页只说明访问统计。" />

      <div className="shell page__body">
        {Object.entries(BODIES).map(([code, body]) => (
          <div key={code} className="page__prose" data-lang-body={code} hidden={code !== 'zh'}>
            {body}
          </div>
        ))}

        {isOn('stats') ? (
          <div className="page__prose">
            <StatsOptout />
          </div>
        ) : null}
      </div>
    </section>
  )
}
